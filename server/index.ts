import express from 'express';
import compression from 'compression';
import path from 'path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import crypto from 'crypto';

import { handleMessagesEndpoint, handleChatCompletionsEndpoint, handleResponsesEndpoint } from './gateway';
import { handleCheckKeyStatus, handleResolveError, handleSystemStatus, handleGetModels, handleGetModelById, handleCountTokens, handleWebSearch, handleUnderstandImage } from './tools';
import { authenticateJwt, requireAdmin } from './auth';
import adminRouter from './admin';
import adminAuthRouter from './adminAuth';
import userRouter from './user';
import { studioRouter } from './studio';
import { teamRouter } from './teams';
import { mcpRouter } from './mcp';
import { benchmarkRouter } from './benchmarks';
import { devEcosystemRouter } from './developerEcosystem';
import { prisma } from './db';
import { globalErrorHandler, NotFoundError } from './errors';
import { recordPageview, handleAnalyticsBeacon } from './analyticsTracker';
import { startModelSyncScheduler, executeModelSync, getModelSyncStatus } from './models/modelSyncService';
import { sweepExpiredSubscriptionCycles } from './subscriptions/quotaReconciliationService';
import { startOperationsMonitor } from './automation/operationsMonitor';

// 0. In-Memory Micro-Cache for High-Traffic Public Endpoints
interface CacheItem<T> {
  data: T;
  expiresAt: number;
}
const apiMemoryCache = new Map<string, CacheItem<any>>();

export function getMemoryCached<T>(key: string): T | null {
  const item = apiMemoryCache.get(key);
  if (item && Date.now() < item.expiresAt) {
    return item.data;
  }
  return null;
}

export function setMemoryCached<T>(key: string, data: T, ttlSeconds: number = 30): void {
  apiMemoryCache.set(key, {
    data,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

import { getJwtSecret } from './jwtConfig';

function validateEnvironmentOnStartup() {
  const isProd = process.env.NODE_ENV === 'production';
  console.log(`[STARTUP AUDIT] Environment: ${process.env.NODE_ENV || 'development'}`);
  
  if (!process.env.DATABASE_URL) {
    if (isProd && process.env.ENFORCE_STRICT_SECRETS === 'true') {
      console.error('[FATAL SECURITY CONFIGURATION ERROR] DATABASE_URL is missing in production environment.');
      process.exit(1);
    } else {
      console.warn(`[STARTUP WARNING] DATABASE_URL is not set. Database connections will fall back to local configuration.`);
    }
  }

  const encryptionKey = process.env.DATA_ENCRYPTION_KEY || process.env.ENCRYPTION_KEY;
  if (isProd && (!encryptionKey || encryptionKey === 'lightningdeals_default_vault_secret')) {
    console.warn(`[SECURITY WARNING] DATA_ENCRYPTION_KEY environment variable is not explicitly configured or using default secret in production mode.`);
  }

  try {
    getJwtSecret();
    console.log('⚡ [STARTUP AUDIT] JWT Cryptographic Secret verified.');
  } catch (err: any) {
    if (isProd && process.env.ENFORCE_STRICT_SECRETS === 'true') {
      console.error(err.message);
      process.exit(1);
    } else {
      console.warn(`[SECURITY NOTICE] ${err.message}`);
      console.warn(`[SECURITY WARNING] Establishing ephemeral high-entropy cryptographic secret for this runtime container.`);
      process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
      console.log('⚡ [STARTUP AUDIT] Ephemeral JWT Cryptographic Secret generated and active.');
    }
  }
}

validateEnvironmentOnStartup();

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 3001;

// Global HTTP Response Compression (Gzip / Brotli for static assets, HTML, JSON)
// Strictly bypass compression for SSE streams and /v1/ API routes to eliminate chunk buffering
app.use(
  compression({
    threshold: 1024,
    filter: (req, res) => {
      if (req.headers['x-no-compression']) return false;
      if (
        req.path.startsWith('/v1/') ||
        req.headers.accept?.includes('text/event-stream') ||
        res.getHeader('Content-Type')?.toString().includes('text/event-stream')
      ) {
        return false;
      }
      return compression.filter(req, res);
    },
  })
);

// Trust 1 reverse proxy hop (Render / Cloudflare) to extract true client IP securely
app.set('trust proxy', 1);

// Request ID Correlation & Security Headers Middleware
app.use((req, res, next) => {
  const existingReqId = req.headers['x-request-id']?.toString();
  const requestId = existingReqId || `req_${crypto.randomUUID().replace(/-/g, '').substring(0, 16)}`;
  (req as any).requestId = requestId;
  res.setHeader('X-Request-ID', requestId);

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(self)');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https: https://www.google-analytics.com; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://secure.payu.in https://test.payu.in https://api.cashfree.com;");
  next();
});

// Liveness probe (Lightweight, zero DB dependency, instant 200 for Render liveness)
const handleLiveness = (req: express.Request, res: express.Response) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
};
app.get('/health', handleLiveness);
app.get('/api/health', handleLiveness);

// Readiness probe (Verifies PostgreSQL database connectivity)
const handleReadiness = async (req: express.Request, res: express.Response) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: 'ready', database: 'connected', timestamp: new Date().toISOString() });
  } catch (err: any) {
    res.status(503).json({ status: 'unhealthy', database: 'disconnected', error: 'Database connectivity unavailable' });
  }
};
app.get('/ready', handleReadiness);
app.get('/api/ready', handleReadiness);

// CORS Hardening
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'https://lightningapi.pro',
  'https://www.lightningapi.pro',
  'https://api.lightningapi.pro',
  'https://lightningdeals-api.onrender.com',
  process.env.VITE_APP_URL || 'https://lightningdeals.ai',
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);

      try {
        const parsed = new URL(origin);
        if (
          parsed.protocol === 'https:' &&
          (parsed.hostname === 'lightningapi.pro' || parsed.hostname.endsWith('.lightningapi.pro'))
        ) {
          return callback(null, true);
        }
      } catch {}

      if (process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }

      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

import { securityThreatDetector } from './securityDetection';
// Automated Security Threat Detector (SQLi, XSS, Path Traversal, Bot Scanners)
app.use(securityThreatDetector);

// Realtime Web Analytics Tracker Middleware
app.use(recordPageview);
app.post('/api/analytics/beacon', handleAnalyticsBeacon);

// 1. Anthropic-Compatible & OpenAI-Compatible API Gateway (Supports /v1, /v1/v1, and /token/v1 aliases)
const gatewayStatusHandler = (req: any, res: any) => res.json({
  status: 'online',
  gateway: 'LightningAPI Gateway',
  version: '2.0.0',
  protocols: ['Anthropic /v1/messages', 'OpenAI /v1/chat/completions'],
  billingModes: ['5-hour rolling pool', '7x usage credits', 'prepaid token packs'],
  docs: 'https://lightningapi.pro/docs'
});

app.get(['/v1', '/v1/', '/token/v1', '/token/v1/'], gatewayStatusHandler);
app.post(['/v1/messages', '/messages', '/v1/v1/messages', '/token/v1/messages'], handleMessagesEndpoint);
app.post(['/v1/chat/completions', '/chat/completions', '/v1/v1/chat/completions', '/token/v1/chat/completions'], handleChatCompletionsEndpoint);
app.post(['/v1/responses', '/responses', '/v1/v1/responses', '/token/v1/responses'], handleResponsesEndpoint);
const modelsHtmlBypass = (handler: any) => (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const isBrowserPageRequest =
    (req.path === '/models' || req.path.startsWith('/models/')) &&
    !req.headers['authorization'] &&
    !req.headers['x-api-key'] &&
    Boolean(req.accepts(['html', 'json']) === 'html');
  if (isBrowserPageRequest) {
    return next();
  }
  return handler(req, res, next);
};

app.get(['/v1/models', '/models', '/v1/v1/models', '/token/v1/models'], modelsHtmlBypass(handleGetModels));
app.get(['/v1/models/:modelId', '/models/:modelId', '/v1/v1/models/:modelId', '/token/v1/models/:modelId'], modelsHtmlBypass(handleGetModelById));
app.post(['/v1/messages/count_tokens', '/messages/count_tokens', '/v1/v1/messages/count_tokens', '/token/v1/messages/count_tokens'], handleCountTokens);

// 2. Built-in Tools Endpoints
app.post('/tools/web_search', handleWebSearch);
app.post('/tools/understand_image', handleUnderstandImage);

import { keyCheckLimiter } from './rateLimit';

// 3. Public System & Key Status Tools
app.get('/api/key-status', keyCheckLimiter, handleCheckKeyStatus);
app.post('/api/key-diagnose', keyCheckLimiter, async (req, res) => {
  const startedAt = Date.now();
  const rawKey = String(req.body?.apiKey || req.headers['x-api-key'] || '').trim();
  const requestedModel = String(req.body?.model || 'claude-sonnet-5.5').trim();
  if (!rawKey) {
    return res.status(400).json({ ok: false, diagnosis: 'Missing API key.', fixHint: 'Paste your sk_live_... key to run diagnostics.' });
  }
  const isOpenAi = requestedModel.toLowerCase().includes('gpt') || requestedModel.toLowerCase().includes('codex') || requestedModel.toLowerCase().startsWith('o');
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const url = `http://127.0.0.1:${PORT}${isOpenAi ? '/v1/chat/completions' : '/v1/messages'}`;
    const probeRes = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(isOpenAi ? { Authorization: `Bearer ${rawKey}` } : { 'x-api-key': rawKey, 'anthropic-version': '2023-06-01' }),
      },
      body: JSON.stringify({
        model: requestedModel,
        max_tokens: 24,
        stream: false,
        messages: [{ role: 'user', content: 'Reply with OK only.' }],
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    const latencyMs = Date.now() - startedAt;
    const bodyText = await probeRes.text();
    let parsed: any = {};
    try { parsed = JSON.parse(bodyText); } catch {}
    if (!probeRes.ok) {
      const errMsg = parsed?.error?.message || `HTTP ${probeRes.status}`;
      let fixHint = 'Check your plan validity and allowed models in the dashboard.';
      if (probeRes.status === 401) fixHint = 'API key is invalid or revoked. Verify you copied the full sk_live_ key.';
      else if (probeRes.status === 402 || errMsg.toLowerCase().includes('exhausted') || errMsg.toLowerCase().includes('balance')) fixHint = 'Your key balance or token quota is exhausted. Top up or purchase a new plan.';
      else if (probeRes.status === 429) fixHint = 'Rate limit or 5-hour rolling window reached. Wait for reset or reduce request frequency.';
      else if (probeRes.status === 403) fixHint = 'This key does not include access to the selected model family.';
      return res.status(200).json({ ok: false, statusCode: probeRes.status, latencyMs, modelTested: requestedModel, textPreview: '', diagnosis: errMsg, fixHint });
    }
    const textPreview = isOpenAi
      ? String(parsed?.choices?.[0]?.message?.content || '').trim()
      : (Array.isArray(parsed?.content) ? parsed.content.filter((b: any) => b?.type === 'text').map((b: any) => b.text).join('').trim() : '');
    const ok = textPreview.length > 0;
    return res.json({
      ok,
      statusCode: probeRes.status,
      latencyMs,
      modelTested: requestedModel,
      textPreview: textPreview.slice(0, 80),
      diagnosis: ok ? 'Gateway & model output verified healthy.' : 'HTTP 200 received but response text was empty.',
      fixHint: ok ? 'Your key is ready for Claude Code, Cursor, OpenCode, and Codex.' : 'Retry or contact support with this diagnostic result.',
    });
  } catch (err: any) {
    return res.status(200).json({
      ok: false,
      statusCode: 504,
      latencyMs: Date.now() - startedAt,
      modelTested: requestedModel,
      textPreview: '',
      diagnosis: err?.message || 'Diagnostic request timed out.',
      fixHint: 'Upstream took too long to respond. Try again in a few seconds.',
    });
  }
});
app.post('/api/tools/resolve-error', handleResolveError);
app.get('/api/system/status', handleSystemStatus);
app.get('/api/models/sync-status', (_req, res) => {
  res.json(getModelSyncStatus());
});
app.post('/api/models/sync', authenticateJwt, requireAdmin, async (_req, res) => {
  try {
    const result = await executeModelSync('MANUAL_ADMIN');
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

import { getAllActivePlansAsync } from './payments/plans';

export const serializePublicPlans = (plansList: any[]) => {
  return plansList.map((p) => {
    const isClaudeRolling =
      (p.planType === 'window' || p.planCategory === 'claude_max_rolling' || p.windowHours === 5) &&
      p.planType !== 'credit' &&
      p.planType !== 'token' &&
      p.planCategory !== 'claude_openai_credits' &&
      p.planCategory !== 'openai_tokens' &&
      p.planCategory !== 'claude_tokens' &&
      p.planCategory !== 'local_models_tokens';

    return {
      id: p.id,
      slug: p.slug || p.id,
      name: p.name,
      displayName: p.displayName || p.name,
      tokenAllowance: p.tokenAllowance.toString(),
      tokenAmount: p.tokenAllowance.toString(),
      tokenDisplay: p.tokenDisplay || `${(Number(p.tokenAllowance) / 1000000).toFixed(0)}M Tokens / ${p.windowHours || 5}h`,
      windowHours: p.windowHours || 5,
      validityDays: p.validityDays || 30,
      rateLimitRpm: p.rateLimitRpm || 100,
      priceInr: p.priceInr,
      originalPriceInr: isClaudeRolling ? p.originalPriceInr : undefined,
      annualPriceInr: p.annualPriceInr ? Number(p.annualPriceInr) : undefined,
      annualOriginalPriceInr: isClaudeRolling && p.annualOriginalPriceInr ? Number(p.annualOriginalPriceInr) : undefined,
      annualValidityDays: p.annualValidityDays || 365,
      currency: p.currency || 'INR',
      tagline: p.tagline || 'Prepaid token capacity with 5-hour rolling renewal',
      badge: p.badge || undefined,
      features: p.features || [],
      featured: p.featured || false,
      enabled: p.enabled,
      sortOrder: p.displayOrder,
      planType: p.planType || 'window',
      planCategory: p.planCategory || (p.planType === 'window' ? 'claude_max_rolling' : p.planType === 'credit' ? 'claude_openai_credits' : 'claude_tokens'),
      creditMultiplier: p.creditMultiplier,
      creditAmountInr: p.creditAmountInr !== undefined && p.creditAmountInr !== null ? p.creditAmountInr : (p.creditMultiplier ? p.priceInr * p.creditMultiplier : undefined),
      creditBalanceDenomination: p.creditBalanceDenomination || 'INR',
      supplierCostInr: p.supplierCostInr,
      supplierAllocation: p.supplierAllocation,
      creditAmountUsd: p.creditAmountUsd,
      bonusCreditsUsd: p.bonusCreditsUsd,
      bonusTokens: p.bonusTokens ? p.bonusTokens.toString() : undefined,
      allowedModelFamilies: p.allowedModelFamilies,
    };
  });
};

// Public Pricing Plans for Frontend (Directly synced with Admin Plans Center)
const getPublicPackagesHandler = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  try {
    const plansList = await getAllActivePlansAsync();
    const serialized = serializePublicPlans(plansList);

    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.json(serialized);
  } catch (err: any) {
    next(err);
  }
};
app.get('/api/pricing/packages', getPublicPackagesHandler);
app.get('/api/plans', getPublicPackagesHandler);

import { checkoutRouter, handlePaymentWebhook, handleCashfreeWebhook, handlePayUOrderRedirect } from './payments/paymentRoutes';

import { healthRouter } from './health';
import { notificationsRouter } from './notifications';
import { customerRewardsRouter } from './rewards/customerRewardRoutes';
import { adminRewardsRouter } from './rewards/adminRewardRoutes';
import { integrationRouter } from './integrations/integrationRoutes';

import { customerSubscriptionRouter } from './subscriptions/customerSubscriptionRoutes';
import { adminFulfillmentRouter } from './adminFulfillmentRoutes';
import { customerReferralRouter } from './referrals/customerReferralRoutes';
import { adminReferralRouter } from './referrals/adminReferralRoutes';
import { whatsappWebhookRouter } from './whatsapp/whatsappWebhookRoutes';
import { adminWhatsAppRouter } from './whatsapp/adminWhatsAppRoutes';
import { adminAIRouter } from './whatsapp/adminAIRoutes';
import { feedbackRouter } from './feedback/feedbackRoutes';

app.use('/api', healthRouter);
app.use('/api', feedbackRouter);
app.use('/api/whatsapp', whatsappWebhookRouter);
app.use('/api/admin/auth', adminAuthRouter);
app.use('/api/admin/whatsapp', adminWhatsAppRouter);
app.use('/api/admin/ai', adminAIRouter);
app.use('/api/admin/fulfillment', adminFulfillmentRouter);
app.use('/api/admin/referrals', adminReferralRouter);
app.use('/api/admin/rewards', adminRewardsRouter);

// Backward-compatible & alias routes for /api/deez
app.use('/api/deez/auth', adminAuthRouter);
app.use('/api/deez/whatsapp', adminWhatsAppRouter);
app.use('/api/deez/ai', adminAIRouter);
app.use('/api/deez/fulfillment', adminFulfillmentRouter);
app.use('/api/deez/referrals', adminReferralRouter);
app.use('/api/deez/rewards', adminRewardsRouter);
app.use('/api/user/notifications', notificationsRouter);
app.use('/api/user/rewards', customerRewardsRouter);
app.use('/api/rewards', customerRewardsRouter);
app.use('/api/user/subscriptions', customerSubscriptionRouter);
app.use('/api/subscriptions', customerSubscriptionRouter);
app.use('/api/user/referrals', customerReferralRouter);
app.use('/api/referrals', customerReferralRouter);
app.use('/api/integrations', integrationRouter);
app.use('/api/checkout', checkoutRouter);
app.get('/pay/:orderId', handlePayUOrderRedirect);
app.post('/api/webhooks/payment', handlePaymentWebhook);
app.post('/api/webhooks/payu', handlePaymentWebhook);
app.post('/api/webhooks/cashfree', handleCashfreeWebhook);

app.use('/api/user/studio', studioRouter);
app.use('/api/user/teams', teamRouter);
app.use('/api/teams', teamRouter);
app.use('/api/user/mcp', mcpRouter);
app.use('/api/user/benchmarks', benchmarkRouter);
app.use('/api/user/developer', devEcosystemRouter);
app.use('/api/user', userRouter);
app.use('/api', userRouter);
app.use('/api/admin', adminRouter);
app.use('/api/deez', adminRouter);

// 5. One-line Terminal Setup Scripts
app.get('/setup.sh', (req, res) => {
  const baseUrl = process.env.LIGHTNINGDEALS_API_URL || 'https://lightningapi.pro';
  res.type('text/plain').send(`#!/bin/bash
echo "⚡ Setting up LightningDeals AI API Gateway..."
read -p "Enter your LightningDeals API key (ld_live_...): " LD_KEY
export ANTHROPIC_BASE_URL="${baseUrl}"
export ANTHROPIC_AUTH_TOKEN="$LD_KEY"
echo "✅ Configuration saved to environment!"
echo "Run 'claude' to start coding with LightningDeals."
`);
});

app.get('/setup.ps1', (req, res) => {
  const baseUrl = process.env.LIGHTNINGDEALS_API_URL || 'https://lightningapi.pro';
  res.type('text/plain').send(`Write-Host "⚡ Setting up LightningDeals AI API Gateway..." -ForegroundColor Cyan
$key = Read-Host "Enter your LightningDeals API key (ld_live_...)"
[Environment]::SetEnvironmentVariable("ANTHROPIC_BASE_URL", "${baseUrl}", "User")
[Environment]::SetEnvironmentVariable("ANTHROPIC_AUTH_TOKEN", $key, "User")
Write-Host "✅ Configuration saved to environment variables!" -ForegroundColor Green
Write-Host "Run 'claude' to start coding with LightningDeals."
`);
});

import fs from 'fs';

// Legacy /admin web route protection: return 404 immediately for web access while preserving /api/admin APIs
app.all(['/admin', '/admin/*'], (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.path.startsWith('/api/admin')) {
    return next();
  }
  res.status(404).send('<!DOCTYPE html><html><head><title>404 Not Found</title></head><body><h1>404 Not Found</h1></body></html>');
});

// 6. Static Web Application & High-Performance Asset Serving
const distPath = path.resolve(import.meta.dirname, '../dist');
console.log('⚡ Static web assets path:', distPath);

// Fast-served immutable hashed bundles (1 year cache)
app.use(
  '/assets',
  express.static(path.join(distPath, 'assets'), {
    maxAge: '1y',
    immutable: true,
  })
);

// General public assets (images, fonts, favicons - cached 1 hour, HTML strictly uncached)
app.use(
  express.static(distPath, {
    index: false, // Prevents express.static from intercepting "/" with 1h cache
    maxAge: '1h',
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
    },
  })
);

// 7. Standard 404 & SPA Catch-all Handler with Live Database Plans Hydration
app.get('*', async (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/v1') || req.path.startsWith('/token') || req.path.startsWith('/tools')) {
    return next(new NotFoundError(`API endpoint ${req.path} not found.`));
  }
  if (req.path.startsWith('/assets/')) {
    return res.status(404).type('text/plain').send('Chunk asset not found');
  }

  const cleanPath = req.path.replace(/^\//, '').replace(/\/$/, '');
  const sectionName = cleanPath.split('/')[0];
  const htmlFileName = sectionName ? `${sectionName}.html` : 'index.html';
  const targetHtmlPath = path.join(distPath, htmlFileName);
  const indexPath = path.join(distPath, 'index.html');

  // Never cache HTML responses so live database pricing and plan changes reflect immediately
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const fileToServe = fs.existsSync(targetHtmlPath) ? targetHtmlPath : (fs.existsSync(indexPath) ? indexPath : null);

  if (fileToServe) {
    try {
      let html = fs.readFileSync(fileToServe, 'utf8');
      const activePlans = await getAllActivePlansAsync();
      const serialized = serializePublicPlans(activePlans);
      const plansScript = `<script>window.__INITIAL_PLANS__=${JSON.stringify(serialized).replace(/</g, '\\u003c')};</script>`;

      if (/window\.__INITIAL_PLANS__\s*=/i.test(html)) {
        html = html.replace(/<script[^>]*>window\.__INITIAL_PLANS__\s*=[\s\S]*?<\/script>/i, plansScript);
      } else if (html.includes('</head>')) {
        html = html.replace('</head>', `${plansScript}</head>`);
      }
      return res.type('html').send(html);
    } catch {
      return res.sendFile(fileToServe);
    }
  }

  res.status(200).send('<!DOCTYPE html><html><body><h1>LightningDeals API Gateway Server Active</h1></body></html>');
});

// 8. Global Error Handling Middleware
app.use(globalErrorHandler);

// Global Exception Process Resilience Listeners
process.on('unhandledRejection', (reason: any) => {
  console.error('[CRITICAL] Unhandled Promise Rejection caught:', reason?.message || reason);
});

process.on('uncaughtException', (err: Error) => {
  console.error('[CRITICAL] Uncaught Exception caught:', err.message || err);
});

app.listen(PORT, () => {
  console.log(`🚀 LightningDeals Backend API Gateway running on port ${PORT}`);
  try {
    startModelSyncScheduler(12);
  } catch (err: any) {
    console.error('[ModelSync] Failed to start scheduler:', err.message);
  }
  try {
    setInterval(() => {
      sweepExpiredSubscriptionCycles().catch((err: any) => {
        console.error('[QuotaSweeper] Background cycle sweep error:', err.message);
      });
    }, 60 * 1000);
  } catch (err: any) {
    console.error('[QuotaSweeper] Failed to start sweeper interval:', err.message);
  }
  try {
    startOperationsMonitor();
  } catch (err: any) {
    console.error('[OpsMonitor] Failed to start operations monitor:', err.message);
  }
});
