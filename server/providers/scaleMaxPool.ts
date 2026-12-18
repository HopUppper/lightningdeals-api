import { prisma, decryptText, encryptText } from '../db';
import { isEncrypted } from '../crypto';
import { isLocalModelFamily, isClaudeOrOpenAIModelFamily } from './credentialResolver';

export interface ScaleMaxPoolEntry {
  keyIndex: number; // 1, 2, 3, 4...
  rawKey: string;
  mode: 'credit' | 'token';
  providerScope: string;
  balanceUsd: number;
  tokensRemaining: number | null;
  models: Set<string>;
  label: string;
  status: string;
  lastSyncedAt: number;
}

const EXTRA_KEYS_SETTING_KEY = 'scalemax_extra_master_keys';
let cachedPool: ScaleMaxPoolEntry[] = [];
let lastPoolRefreshAt = 0;
let refreshInFlight: Promise<ScaleMaxPoolEntry[]> | null = null;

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

export async function getExtraScaleMaxKeysEncrypted(): Promise<string[]> {
  try {
    const row = await prisma.systemSetting.findUnique({ where: { key: EXTRA_KEYS_SETTING_KEY } });
    if (!row?.value) return [];
    const parsed = JSON.parse(row.value);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string' && x.trim().length > 0) : [];
  } catch {
    return [];
  }
}

export async function saveExtraScaleMaxKeysEncrypted(keys: string[]): Promise<void> {
  const clean = keys.filter((k) => typeof k === 'string' && k.trim().length > 0);
  await prisma.systemSetting.upsert({
    where: { key: EXTRA_KEYS_SETTING_KEY },
    update: { value: JSON.stringify(clean) },
    create: { key: EXTRA_KEYS_SETTING_KEY, value: JSON.stringify(clean) },
  });
}

async function probeSingleScaleMaxKey(keyIndex: number, rawKey: string): Promise<ScaleMaxPoolEntry | null> {
  if (!rawKey) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const [usageRes, modelsRes] = await Promise.all([
      fetch('https://api.scalemax.pro/v1/usage', {
        headers: { Authorization: `Bearer ${rawKey}`, 'User-Agent': 'LightningAPI-Pool/1.0' },
        signal: controller.signal,
      }).catch(() => null),
      fetch('https://api.scalemax.pro/v1/models', {
        headers: { Authorization: `Bearer ${rawKey}`, 'User-Agent': 'LightningAPI-Pool/1.0' },
        signal: controller.signal,
      }).catch(() => null),
    ]);
    clearTimeout(timer);

    if (!usageRes || !usageRes.ok) return null;
    const usageData: any = await usageRes.json().catch(() => ({}));
    const rawMode = String(usageData?.key?.mode || 'credit').toLowerCase();
    const mode: 'credit' | 'token' = rawMode === 'token' ? 'token' : 'credit';
    const providerScope = String(usageData?.key?.provider_scope || 'universal').toLowerCase();
    const balanceUsd = Number(usageData?.credits?.balance ?? usageData?.credits?.remaining_usd ?? 0) || 0;
    const tokensRemaining = usageData?.tokens?.remaining !== undefined ? Number(usageData.tokens.remaining) : null;
    const label = String(usageData?.key?.label || `Key #${keyIndex}`);
    const status = String(usageData?.key?.status || 'active').toLowerCase();

    const models = new Set<string>();
    if (modelsRes && modelsRes.ok) {
      const mData: any = await modelsRes.json().catch(() => ({}));
      if (Array.isArray(mData?.data)) {
        for (const m of mData.data) {
          if (m?.id && typeof m.id === 'string') {
            models.add(m.id.toLowerCase());
          }
        }
      }
    }

    return {
      keyIndex,
      rawKey,
      mode,
      providerScope,
      balanceUsd,
      tokensRemaining,
      models,
      label,
      status,
      lastSyncedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

export async function refreshScaleMaxPool(force = false): Promise<ScaleMaxPoolEntry[]> {
  if (!force && cachedPool.length > 0 && Date.now() - lastPoolRefreshAt < 15000) {
    return cachedPool;
  }
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const scalemax = await prisma.vendorProvider.findFirst({ where: { slug: 'scalemax' } });
      if (!scalemax) return [];

      const extraEnc = await getExtraScaleMaxKeysEncrypted();
      const rawSlots: { keyIndex: number; rawKey: string }[] = [
        { keyIndex: 1, rawKey: safeDecrypt(scalemax.tokenApiKeyEncrypted) },
        { keyIndex: 2, rawKey: safeDecrypt(scalemax.localTokenApiKeyEncrypted) },
        { keyIndex: 3, rawKey: safeDecrypt(scalemax.creditApiKeyEncrypted) },
        ...extraEnc.map((enc, idx) => ({ keyIndex: 4 + idx, rawKey: safeDecrypt(enc) })),
      ].filter((s) => Boolean(s.rawKey));

      const probed = await Promise.all(rawSlots.map((s) => probeSingleScaleMaxKey(s.keyIndex, s.rawKey)));
      const valid = probed.filter((p): p is ScaleMaxPoolEntry => p !== null);
      if (valid.length > 0 || rawSlots.length === 0) {
        cachedPool = valid;
        lastPoolRefreshAt = Date.now();
      }
      return cachedPool;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

function matchesScopeAndModel(entry: ScaleMaxPoolEntry, targetModel?: string): boolean {
  if (!targetModel) return true;
  const norm = targetModel.toLowerCase().trim();
  if (entry.models.size > 0 && entry.models.has(norm)) return true;

  const isLocal = isLocalModelFamily(norm);
  const scope = entry.providerScope;
  if (scope === 'universal' || scope === 'all') return true;
  if (scope === 'local') return isLocal;
  if (scope === 'both' || scope === 'claude_openai') return isClaudeOrOpenAIModelFamily(norm) || !isLocal;
  if (scope === 'anthropic' || scope === 'claude') return norm.includes('claude') || norm.includes('fable');
  if (scope === 'openai') return !isLocal && (norm.startsWith('gpt-') || norm.startsWith('o1') || norm.startsWith('o3') || norm.includes('codex'));
  return entry.models.size === 0;
}

export function selectFromScaleMaxPoolSync(
  billingType: 'credit' | 'token',
  targetModel?: string
): ScaleMaxPoolEntry | null {
  // Trigger background refresh if stale without blocking the request path
  if (Date.now() - lastPoolRefreshAt > 15000 && !refreshInFlight) {
    refreshScaleMaxPool(false).catch(() => {});
  }

  const modeMatches = cachedPool.filter((e) => e.mode === billingType && e.status === 'active');
  if (modeMatches.length === 0) return null;

  const modelMatches = modeMatches.filter((e) => matchesScopeAndModel(e, targetModel));
  const candidates = modelMatches.length > 0 ? modelMatches : modeMatches;

  // Prefer funded keys (> $0.001 or tokensRemaining > 0), sorted by highest remaining balance
  const sorted = [...candidates].sort((a, b) => {
    const aFunded = billingType === 'credit' ? (a.balanceUsd > 0.001 ? 1 : 0) : ((a.tokensRemaining ?? 0) > 0 || a.balanceUsd > 0.001 ? 1 : 0);
    const bFunded = billingType === 'credit' ? (b.balanceUsd > 0.001 ? 1 : 0) : ((b.tokensRemaining ?? 0) > 0 || b.balanceUsd > 0.001 ? 1 : 0);
    if (aFunded !== bFunded) return bFunded - aFunded;
    return b.balanceUsd - a.balanceUsd;
  });

  return sorted[0] || null;
}

export function getCachedScaleMaxPool(): ScaleMaxPoolEntry[] {
  return cachedPool;
}

// Warm the pool on server boot
refreshScaleMaxPool(true).catch(() => {});
