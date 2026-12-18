import { prisma, decryptText } from '../db';
import { isEncrypted } from '../crypto';
import { refreshScaleMaxPool, getCachedScaleMaxPool, ScaleMaxPoolEntry } from '../providers/scaleMaxPool';
import { recordAuditEvent } from '../auditLogger';
import { dispatchNotification } from '../notifications';
import { WhatsAppClient } from '../whatsapp/whatsappClient';
import { AutomationEngine } from './jobs';
import { mapToUpstreamModel } from '../gateway';

export interface AlertItem {
  id: string;
  severity: 'warning' | 'critical' | 'info';
  source: string;
  message: string;
  timestamp: string;
}

export interface CanaryResult {
  ok: boolean;
  model: string;
  latencyMs: number;
  textPreview: string;
  error?: string;
  checkedAt: string;
}

export interface OperationsConfig {
  adminAlertWhatsapp: string;
  adminAlertWebhookUrl: string;
  lowBalanceThresholdUsd: number;
  autoCanaryEnabled: boolean;
  dailyDigestEnabled: boolean;
  digestHourUtc: number;
}

export interface AdminDigest {
  generatedAt: string;
  windowHours: number;
  ordersPaid24h: number;
  revenueInr24h: number;
  newCustomers24h: number;
  requests24h: number;
  failedRequests24h: number;
  avgLatencyMs24h: number;
  openSupportTickets: number;
  scaleMaxSlots: Array<{
    keyIndex: number;
    label: string;
    mode: string;
    balanceUsd: number;
    tokensRemaining: number | null;
    status: string;
  }>;
  latestCanary: CanaryResult | null;
  formattedSummary: string;
}

const OPS_CONFIG_KEY = 'operations_automation_config';
const ALERT_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 hours per alert key

const alertCooldowns = new Map<string, number>();
const recentAlerts: AlertItem[] = [];
let latestCanary: CanaryResult | null = null;
let lastWatcherRunAt: string | null = null;
let lastLifecycleRunAt: string | null = null;
let lastDigestSentDateUtc: string | null = null;
let started = false;

function safeDecrypt(val?: string | null): string {
  if (!val || typeof val !== 'string' || !val.trim()) return '';
  const trimmed = val.trim();
  if (isEncrypted(trimmed)) {
    try {
      return decryptText(trimmed).trim();
    } catch {
      return '';
    }
  }
  return trimmed;
}

function pushRecentAlert(item: AlertItem) {
  recentAlerts.unshift(item);
  if (recentAlerts.length > 30) recentAlerts.length = 30;
}

export async function getOperationsConfig(): Promise<OperationsConfig> {
  const defaults: OperationsConfig = {
    adminAlertWhatsapp: process.env.ADMIN_ALERT_WHATSAPP || '',
    adminAlertWebhookUrl: process.env.ADMIN_ALERT_WEBHOOK_URL || '',
    lowBalanceThresholdUsd: Number(process.env.LOW_BALANCE_ALERT_USD || 5),
    autoCanaryEnabled: true,
    dailyDigestEnabled: true,
    digestHourUtc: 4, // 09:30 IST
  };
  try {
    const row = await prisma.systemSetting.findUnique({ where: { key: OPS_CONFIG_KEY } });
    if (!row?.value) return defaults;
    const parsed = JSON.parse(row.value);
    return {
      adminAlertWhatsapp: typeof parsed.adminAlertWhatsapp === 'string' ? parsed.adminAlertWhatsapp : defaults.adminAlertWhatsapp,
      adminAlertWebhookUrl: typeof parsed.adminAlertWebhookUrl === 'string' ? parsed.adminAlertWebhookUrl : defaults.adminAlertWebhookUrl,
      lowBalanceThresholdUsd: typeof parsed.lowBalanceThresholdUsd === 'number' && parsed.lowBalanceThresholdUsd >= 0 ? parsed.lowBalanceThresholdUsd : defaults.lowBalanceThresholdUsd,
      autoCanaryEnabled: typeof parsed.autoCanaryEnabled === 'boolean' ? parsed.autoCanaryEnabled : defaults.autoCanaryEnabled,
      dailyDigestEnabled: typeof parsed.dailyDigestEnabled === 'boolean' ? parsed.dailyDigestEnabled : defaults.dailyDigestEnabled,
      digestHourUtc: typeof parsed.digestHourUtc === 'number' ? parsed.digestHourUtc : defaults.digestHourUtc,
    };
  } catch {
    return defaults;
  }
}

export async function saveOperationsConfig(partial: Partial<OperationsConfig>): Promise<OperationsConfig> {
  const current = await getOperationsConfig();
  const next: OperationsConfig = {
    ...current,
    ...partial,
  };
  await prisma.systemSetting.upsert({
    where: { key: OPS_CONFIG_KEY },
    update: { value: JSON.stringify(next) },
    create: { key: OPS_CONFIG_KEY, value: JSON.stringify(next) },
  });
  return next;
}

async function sendAdminAlert(dedupeKey: string, severity: 'warning' | 'critical' | 'info', source: string, message: string, force = false) {
  const now = Date.now();
  const lastSent = alertCooldowns.get(dedupeKey) || 0;
  if (!force && now - lastSent < ALERT_COOLDOWN_MS) {
    return false;
  }
  alertCooldowns.set(dedupeKey, now);

  const item: AlertItem = {
    id: `${dedupeKey}_${now}`,
    severity,
    source,
    message,
    timestamp: new Date().toISOString(),
  };
  pushRecentAlert(item);

  await recordAuditEvent({
    eventType: 'OPERATIONS_ALERT',
    severity: severity === 'critical' ? 'CRITICAL' : severity === 'warning' ? 'WARN' : 'INFO',
    actorType: 'SYSTEM',
    resourceType: 'OPERATIONS',
    resourceId: dedupeKey,
    action: 'DISPATCH_ADMIN_ALERT',
    result: 'SUCCESS',
    metadata: { source, message },
  }).catch(() => {});

  const cfg = await getOperationsConfig();
  if (cfg.adminAlertWhatsapp && cfg.adminAlertWhatsapp.trim()) {
    await WhatsAppClient.sendMessage({
      to: cfg.adminAlertWhatsapp.trim(),
      text: `⚡ *LightningAPI ${severity.toUpperCase()} Alert*\nSource: ${source}\n\n${message}`,
    }).catch(() => {});
  }
  if (cfg.adminAlertWebhookUrl && cfg.adminAlertWebhookUrl.trim()) {
    await fetch(cfg.adminAlertWebhookUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'lightningapi_alert', ...item }),
    }).catch(() => {});
  }
  return true;
}

/**
 * 1. Master Key Balance & Upstream Health Watcher
 */
export async function runMasterKeyHealthWatch(): Promise<{ slotsChecked: number; alertsTriggered: number }> {
  lastWatcherRunAt = new Date().toISOString();
  const cfg = await getOperationsConfig();
  const pool: ScaleMaxPoolEntry[] = await refreshScaleMaxPool(true).catch(() => getCachedScaleMaxPool());

  let alertsTriggered = 0;
  for (const slot of pool) {
    if (slot.status !== 'active') {
      const sent = await sendAdminAlert(
        `scalemax_slot_${slot.keyIndex}_status`,
        'critical',
        `ScaleMax Slot #${slot.keyIndex} (${slot.label})`,
        `Master key status is "${slot.status}". Traffic will route to healthy backup slots.`
      );
      if (sent) alertsTriggered++;
    } else if (slot.mode === 'credit' && slot.balanceUsd <= 1.0) {
      const sent = await sendAdminAlert(
        `scalemax_slot_${slot.keyIndex}_critical_bal`,
        'critical',
        `ScaleMax Credit Slot #${slot.keyIndex} (${slot.label})`,
        `Critically low balance: $${slot.balanceUsd.toFixed(2)} remaining. Please top up soon.`
      );
      if (sent) alertsTriggered++;
    } else if (slot.mode === 'credit' && slot.balanceUsd <= cfg.lowBalanceThresholdUsd) {
      const sent = await sendAdminAlert(
        `scalemax_slot_${slot.keyIndex}_low_bal`,
        'warning',
        `ScaleMax Credit Slot #${slot.keyIndex} (${slot.label})`,
        `Low balance warning: $${slot.balanceUsd.toFixed(2)} remaining (threshold $${cfg.lowBalanceThresholdUsd.toFixed(2)}).`
      );
      if (sent) alertsTriggered++;
    } else if (slot.mode === 'token' && slot.tokensRemaining !== null && slot.tokensRemaining <= 500_000) {
      const sent = await sendAdminAlert(
        `scalemax_slot_${slot.keyIndex}_low_tok`,
        slot.tokensRemaining <= 0 ? 'critical' : 'warning',
        `ScaleMax Token Slot #${slot.keyIndex} (${slot.label})`,
        `Low token balance: ${slot.tokensRemaining.toLocaleString()} tokens remaining.`
      );
      if (sent) alertsTriggered++;
    }
  }

  return { slotsChecked: pool.length, alertsTriggered };
}

/**
 * 2. Synthetic Gateway Canary Self-Check
 */
export async function runGatewayCanary(): Promise<CanaryResult> {
  const startedAt = Date.now();
  const model = 'claude-sonnet-5.5';
  try {
    const pool = getCachedScaleMaxPool();
    const funded = pool.find((s) => s.mode === 'credit' && s.status === 'active' && s.balanceUsd > 0.05)
      || pool.find((s) => s.status === 'active');

    let rawKey = funded?.rawKey || '';
    let baseUrl = 'https://api.scalemax.pro/v1';

    if (!rawKey) {
      const opus = await prisma.vendorProvider.findFirst({ where: { slug: 'opusmax', status: { not: 'disabled' } } });
      if (opus?.masterApiKeyEncrypted) {
        rawKey = safeDecrypt(opus.masterApiKeyEncrypted);
        baseUrl = (opus.baseUrl || 'https://api.opusmax.pro/v1').replace(/\/+$/, '');
      }
    }

    if (!rawKey) {
      latestCanary = {
        ok: false,
        model,
        latencyMs: Date.now() - startedAt,
        textPreview: '',
        error: 'No funded upstream master key available for canary probe.',
        checkedAt: new Date().toISOString(),
      };
      return latestCanary;
    }

    const upstreamModel = mapToUpstreamModel(model);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const targetUrl = baseUrl.endsWith('/messages') ? baseUrl : `${baseUrl}/messages`;
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': rawKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: upstreamModel,
        max_tokens: 16,
        stream: false,
        messages: [{ role: 'user', content: 'Reply with OK only.' }],
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    const latencyMs = Date.now() - startedAt;
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      latestCanary = {
        ok: false,
        model,
        latencyMs,
        textPreview: '',
        error: `Upstream HTTP ${res.status}: ${errBody.slice(0, 140)}`,
        checkedAt: new Date().toISOString(),
      };
      await sendAdminAlert('gateway_canary_fail', 'critical', 'Gateway Canary', `Canary failed (${latestCanary.error})`);
      return latestCanary;
    }

    const data: any = await res.json().catch(() => ({}));
    const textPreview = Array.isArray(data?.content)
      ? data.content.filter((b: any) => b?.type === 'text').map((b: any) => b.text).join('').trim()
      : '';

    const ok = textPreview.length > 0;
    latestCanary = {
      ok,
      model,
      latencyMs,
      textPreview: textPreview.slice(0, 60),
      error: ok ? undefined : 'Upstream returned HTTP 200 with empty text content.',
      checkedAt: new Date().toISOString(),
    };

    if (!ok) {
      await sendAdminAlert('gateway_canary_empty', 'critical', 'Gateway Canary', 'Canary returned HTTP 200 but empty text output.');
    }
    return latestCanary;
  } catch (err: any) {
    latestCanary = {
      ok: false,
      model,
      latencyMs: Date.now() - startedAt,
      textPreview: '',
      error: err?.message || 'Canary request failed',
      checkedAt: new Date().toISOString(),
    };
    await sendAdminAlert('gateway_canary_error', 'critical', 'Gateway Canary', `Canary exception: ${latestCanary.error}`);
    return latestCanary;
  }
}

/**
 * 3. Customer Low-Balance Proactive Notifications (deduplicated every 24h)
 */
export async function runCustomerQuotaAlerts(): Promise<{ notified: number }> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  let notified = 0;

  try {
    const lowCreditKeys = await prisma.apiKey.findMany({
      where: {
        status: 'active',
        billingType: 'credit',
        userId: { not: null },
        remainingUsd: { gt: 0, lte: 1.0 },
      },
      take: 30,
    });

    for (const key of lowCreditKeys) {
      if (!key.userId) continue;
      const existing = await prisma.notification.findFirst({
        where: {
          userId: key.userId,
          title: { contains: key.name || 'API Key' },
          createdAt: { gte: since },
        },
      });
      if (existing) continue;

      await dispatchNotification({
        event: 'SUBSCRIPTION_EXPIRING',
        userId: key.userId,
        title: `Low Credit Balance on ${key.name || 'API Key'}`,
        message: `Your API key "${key.name}" has $${Number(key.remainingUsd || 0).toFixed(2)} remaining. Top up or purchase a plan to avoid interruption.`,
        type: 'warning',
        metadata: { apiKeyId: key.id, remainingUsd: key.remainingUsd },
      });
      notified++;
    }
  } catch {
    // Non-fatal
  }

  return { notified };
}

/**
 * 4. Daily Admin Operations Digest
 */
export async function buildAdminDigest(): Promise<AdminDigest> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [paidOrders, newCustomers, requests24h, failedRequests24h, avgLatencyAgg, openSupportTickets] = await Promise.all([
    prisma.order.findMany({
      where: { paymentStatus: { in: ['PAID', 'CAPTURED'] }, createdAt: { gte: since } },
      select: { amountInr: true },
    }),
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.apiRequest.count({ where: { createdAt: { gte: since } } }),
    prisma.apiRequest.count({ where: { createdAt: { gte: since }, statusCode: { gte: 400 } } }),
    prisma.apiRequest.aggregate({ where: { createdAt: { gte: since } }, _avg: { latencyMs: true } }),
    prisma.supportTicket.count({ where: { status: { in: ['Open', 'Awaiting Support', 'open'] } } }),
  ]);

  const ordersPaid24h = paidOrders.length;
  const revenueInr24h = paidOrders.reduce((acc, o) => acc + (Number(o.amountInr) || 0), 0);
  const avgLatencyMs24h = Math.round(avgLatencyAgg._avg.latencyMs || 0);
  const pool = getCachedScaleMaxPool();

  const scaleMaxSlots = pool.map((s) => ({
    keyIndex: s.keyIndex,
    label: s.label,
    mode: s.mode,
    balanceUsd: s.balanceUsd,
    tokensRemaining: s.tokensRemaining,
    status: s.status,
  }));

  const slotLines = scaleMaxSlots.length > 0
    ? scaleMaxSlots.map((s) => `• Slot #${s.keyIndex} (${s.label}, ${s.mode}): ${s.mode === 'credit' ? `$${s.balanceUsd.toFixed(2)}` : `${(s.tokensRemaining ?? 0).toLocaleString()} tok`} [${s.status}]`).join('\n')
    : '• No ScaleMax slots cached yet';

  const formattedSummary = [
    `📊 *LightningAPI 24h Digest*`,
    `• Revenue: ₹${revenueInr24h.toLocaleString('en-IN')} (${ordersPaid24h} paid orders)`,
    `• New Customers: ${newCustomers}`,
    `• Gateway Traffic: ${requests24h} reqs (${failedRequests24h} errors, avg ${avgLatencyMs24h}ms)`,
    `• Open Support Tickets: ${openSupportTickets}`,
    `• Canary: ${latestCanary ? (latestCanary.ok ? `PASS (${latestCanary.latencyMs}ms)` : `FAIL (${latestCanary.error})`) : 'Not run yet'}`,
    `\n*Master Key Balances:*\n${slotLines}`,
  ].join('\n');

  return {
    generatedAt: new Date().toISOString(),
    windowHours: 24,
    ordersPaid24h,
    revenueInr24h,
    newCustomers24h: newCustomers,
    requests24h,
    failedRequests24h,
    avgLatencyMs24h,
    openSupportTickets,
    scaleMaxSlots,
    latestCanary,
    formattedSummary,
  };
}

export async function getOperationsSnapshot() {
  const [config, digest] = await Promise.all([getOperationsConfig(), buildAdminDigest()]);
  return {
    started,
    lastWatcherRunAt,
    lastLifecycleRunAt,
    lastDigestSentDateUtc,
    latestCanary,
    recentAlerts,
    config,
    digest,
  };
}

export function startOperationsMonitor() {
  if (started) return;
  started = true;

  // Initial warm check 15s after boot
  setTimeout(() => {
    runMasterKeyHealthWatch().catch(() => {});
    runGatewayCanary().catch(() => {});
  }, 15_000);

  // Master key balance & health watcher every 3 minutes
  setInterval(() => {
    runMasterKeyHealthWatch().catch((err) => console.error('[OpsMonitor] Watch error:', err?.message));
  }, 3 * 60 * 1000);

  // Gateway canary + customer low-balance alerts every 15 minutes
  setInterval(async () => {
    const cfg = await getOperationsConfig().catch(() => null);
    if (!cfg || cfg.autoCanaryEnabled) {
      await runGatewayCanary().catch(() => {});
    }
    await runCustomerQuotaAlerts().catch(() => {});
  }, 15 * 60 * 1000);

  // Lifecycle automation (expiry, reminders, pending fulfillments) every 10 minutes
  setInterval(() => {
    lastLifecycleRunAt = new Date().toISOString();
    AutomationEngine.runAllJobs().catch((err) => console.error('[AutomationEngine] Job error:', err?.message));
  }, 10 * 60 * 1000);

  // Daily digest dispatcher check every 30 minutes
  setInterval(async () => {
    try {
      const cfg = await getOperationsConfig();
      if (!cfg.dailyDigestEnabled) return;
      const now = new Date();
      const todayUtc = now.toISOString().slice(0, 10);
      if (now.getUTCHours() === cfg.digestHourUtc && lastDigestSentDateUtc !== todayUtc) {
        lastDigestSentDateUtc = todayUtc;
        const digest = await buildAdminDigest();
        await sendAdminAlert(`daily_digest_${todayUtc}`, 'info', 'Daily Operations Digest', digest.formattedSummary, true);
      }
    } catch {}
  }, 30 * 60 * 1000);

  console.log('⚡ [OpsMonitor] Background automation, master key watcher, canary & lifecycle jobs started.');
}
