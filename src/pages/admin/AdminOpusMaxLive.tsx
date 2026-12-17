import React, { useState, useEffect } from 'react';
import {
  Zap,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Key,
  Activity,
  Cpu,
  Eye,
  EyeOff,
  X,
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
} from 'lucide-react';
import { adminFetch } from '../../utils/api';

interface OpusMaxKeyTelemetry {
  slot: string;
  label: string;
  family: 'claude' | 'codex' | 'other';
  providerId?: string | null;
  baseUrl: string;
  keyPrefix: string;
  status: 'HEALTHY' | 'OVER_LIMIT' | 'INACTIVE' | 'UNCONFIGURED' | 'AUTH_FAILED' | 'ERROR' | 'UNREACHABLE';
  statusCode?: number;
  latencyMs: number | null;
  planName?: string;
  windowHours: number;
  limitTokens: number;
  consumedTokens: number;
  remainingTokens: number;
  usagePercent: number;
  remainingPercent: number;
  windowActive: boolean;
  windowStartedAt: string | null;
  windowResetAt: string | null;
  resetSeconds: number | null;
  rateLimitRpm?: number | null;
  totalRequests?: number;
  last24hRequests?: number;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  createdAt?: string | null;
  isActive: boolean;
  isExpired: boolean;
  isOverLimit: boolean;
  byModel?: Record<string, any> | null;
  recentLogs?: any[];
  error?: string;
}

function formatTokens(n: number): string {
  if (!n || n <= 0) return '0';
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function formatCountdown(resetAtIso: string | null, nowMs: number): string {
  if (!resetAtIso) return '—';
  const target = new Date(resetAtIso).getTime();
  if (Number.isNaN(target)) return '—';
  const diffSec = Math.max(0, Math.floor((target - nowMs) / 1000));
  if (diffSec === 0) return '00:00:00 (Resetting)';
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const AdminOpusMaxLive: React.FC = () => {
  const [keys, setKeys] = useState<OpusMaxKeyTelemetry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());
  const [autoRefreshSecs, setAutoRefreshSecs] = useState<number>(3);
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [expandedSlot, setExpandedSlot] = useState<string | null>(null);

  // Add / Rotate Key Modal
  const [modalKey, setModalKey] = useState<OpusMaxKeyTelemetry | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [baseUrlInput, setBaseUrlInput] = useState('https://api.opusmax.pro');
  const [showSecret, setShowSecret] = useState(false);
  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const fetchLiveStatus = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await adminFetch('/api/admin/providers/opusmax/live-status');
      if (res.ok) {
        const data = await res.json();
        setKeys(data.keys || []);
        setLastRefreshedAt(new Date());
      }
    } catch (err) {
      console.error('Failed to fetch OpusMax live telemetry:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLiveStatus(false);
  }, []);

  // Auto-poll upstream
  useEffect(() => {
    if (autoRefreshSecs <= 0) return;
    const interval = setInterval(() => {
      fetchLiveStatus(true);
    }, autoRefreshSecs * 1000);
    return () => clearInterval(interval);
  }, [autoRefreshSecs]);

  // 1-second live countdown ticker for 5-hour rolling window reset times
  useEffect(() => {
    const ticker = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(ticker);
  }, []);

  const openUpdateModal = (k: OpusMaxKeyTelemetry) => {
    setModalKey(k);
    setKeyInput('');
    setBaseUrlInput(k.baseUrl || 'https://api.opusmax.pro');
    setShowSecret(false);
    setValidationResult(null);
    setSaveMessage(null);
  };

  const handleValidate = async () => {
    if (!keyInput.trim()) return;
    setValidating(true);
    setValidationResult(null);
    try {
      const res = await adminFetch('/api/admin/providers/opusmax/validate-key', {
        method: 'POST',
        body: JSON.stringify({
          apiKey: keyInput.trim(),
          baseUrl: baseUrlInput.trim(),
        }),
      });
      const data = await res.json();
      setValidationResult(data);
    } catch (err: any) {
      setValidationResult({ valid: false, error: err.message || 'Validation failed' });
    } finally {
      setValidating(false);
    }
  };

  const handleSaveKey = async () => {
    if (!modalKey || !keyInput.trim()) return;
    setSaving(true);
    try {
      const res = await adminFetch('/api/admin/providers/opusmax/update-key', {
        method: 'POST',
        body: JSON.stringify({
          slot: modalKey.slot,
          providerId: modalKey.providerId,
          apiKey: keyInput.trim(),
          baseUrl: baseUrlInput.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSaveMessage('Key updated and activated!');
        await fetchLiveStatus(true);
        setTimeout(() => {
          setModalKey(null);
        }, 1000);
      } else {
        setValidationResult({ valid: false, error: data.error?.message || 'Failed to save key' });
      }
    } catch (err: any) {
      setValidationResult({ valid: false, error: err.message || 'Network error' });
    } finally {
      setSaving(false);
    }
  };

  const claudeKey = keys.find((k) => k.slot === 'claude' || k.family === 'claude');
  const codexKey = keys.find((k) => k.slot === 'codex' || k.family === 'codex');
  const activeCount = keys.filter((k) => k.status === 'HEALTHY').length;
  const total24hRequests = keys.reduce((acc, k) => acc + (k.last24hRequests || 0), 0);
  const totalRequestsAll = keys.reduce((acc, k) => acc + (k.totalRequests || 0), 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* HEADER WITH REAL-TIME AUTO-REFRESH CONTROLS */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-50 border border-violet-200/70 text-[#6D28D9]">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold text-zinc-950 tracking-tight font-display">
                  OpusMax Live 5-Hour Rolling Plans
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live · {lastRefreshedAt.toLocaleTimeString()}
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">
                Real-time 5-hour rolling quota, remaining tokens, and reset timers for Claude and Codex retrieved directly from OpusMax.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-[#FAF9F7] border border-zinc-200 rounded-xl p-1 text-xs">
            <span className="text-[11px] text-zinc-500 px-2 font-medium">
              {autoRefreshSecs > 0 ? `Auto: ${autoRefreshSecs}s` : 'Paused'}
            </span>
            {[2, 3, 5].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setAutoRefreshSecs(sec)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  autoRefreshSecs === sec ? 'bg-[#6D28D9] text-white' : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {sec}s
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAutoRefreshSecs(autoRefreshSecs === 0 ? 3 : 0)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                autoRefreshSecs === 0 ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {autoRefreshSecs === 0 ? 'Resume' : 'Pause'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => fetchLiveStatus(false)}
            disabled={isRefreshing}
            className="ui-button-primary text-xs px-3.5 gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Syncing...' : 'Refresh Now'}</span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* TOP REMAINING QUOTA & TIME REMAINING STRIP (MOST IMPORTANT)  */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Claude 5h Remaining */}
        <div className="bg-white border border-violet-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Claude 5h Remaining</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-50 text-[#6D28D9] border border-violet-200">
              Claude
            </span>
          </div>
          {claudeKey?.status === 'HEALTHY' || claudeKey?.status === 'OVER_LIMIT' ? (
            <>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl sm:text-3xl font-bold font-display text-zinc-950 tabular-nums">
                  {claudeKey.remainingPercent.toFixed(1)}%
                </span>
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  {formatTokens(claudeKey.remainingTokens)} left
                </span>
              </div>
              <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#6D28D9] transition-all"
                  style={{ width: `${Math.min(100, claudeKey.remainingPercent)}%` }}
                />
              </div>
              <p className="text-xs text-zinc-500 flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                <span>Resets in {formatCountdown(claudeKey.windowResetAt, nowMs)}</span>
              </p>
            </>
          ) : (
            <>
              <div className="text-xl font-bold font-display text-zinc-400">
                {claudeKey?.status || 'Loading...'}
              </div>
              <p className="text-xs text-zinc-500">Configure or check Claude key below</p>
            </>
          )}
        </div>

        {/* Codex 5h Remaining */}
        <div className="bg-white border border-emerald-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Codex 5h Remaining</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Codex
            </span>
          </div>
          {codexKey?.status === 'HEALTHY' || codexKey?.status === 'OVER_LIMIT' ? (
            <>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl sm:text-3xl font-bold font-display text-zinc-950 tabular-nums">
                  {codexKey.remainingPercent.toFixed(1)}%
                </span>
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  {formatTokens(codexKey.remainingTokens)} left
                </span>
              </div>
              <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all"
                  style={{ width: `${Math.min(100, codexKey.remainingPercent)}%` }}
                />
              </div>
              <p className="text-xs text-zinc-500 flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                <span>Resets in {formatCountdown(codexKey.windowResetAt, nowMs)}</span>
              </p>
            </>
          ) : (
            <>
              <div className="text-xl font-bold font-display text-zinc-400">
                {codexKey?.status || 'Not Configured'}
              </div>
              <p className="text-xs text-zinc-500">Add your Codex 5h key below</p>
            </>
          )}
        </div>

        {/* Active 5h Keys */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Active Rolling Keys</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-display text-zinc-950 tabular-nums">
            {activeCount} / {keys.length}
          </div>
          <p className="text-xs text-zinc-500">5-hour sliding window plans</p>
        </div>

        {/* Requests */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Upstream Requests</span>
            <Activity className="w-4 h-4 text-[#6D28D9]" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-display text-zinc-950 tabular-nums">
            {total24hRequests.toLocaleString()}
          </div>
          <p className="text-xs text-zinc-500 tabular-nums">
            Last 24h · {totalRequestsAll.toLocaleString()} all-time
          </p>
        </div>
      </div>

      {/* ============================================================ */}
      {/* PER-KEY DETAILED TELEMETRY CARDS (CLAUDE + CODEX)            */}
      {/* ============================================================ */}
      {loading && keys.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center text-sm text-zinc-500">
          Connecting to OpusMax live key status...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {keys.map((k) => {
            const isHealthy = k.status === 'HEALTHY';
            const isOverLimit = k.status === 'OVER_LIMIT';
            const isExpanded = expandedSlot === k.slot;
            const modelEntries = k.byModel ? Object.entries(k.byModel) : [];

            return (
              <div
                key={k.slot}
                className={`bg-white rounded-2xl border p-6 shadow-[0_1px_2px_rgba(24,24,27,0.04)] space-y-5 ${
                  isHealthy ? 'border-zinc-200' : isOverLimit ? 'border-amber-300' : 'border-rose-200'
                }`}
              >
                {/* Top Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          k.family === 'codex'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-violet-50 text-[#6D28D9] border-violet-200'
                        }`}
                      >
                        {k.family === 'codex' ? 'Codex 5h Rolling' : 'Claude 5h Rolling'}
                      </span>
                      {k.planName && (
                        <span className="text-xs font-mono text-zinc-500">{k.planName}</span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-zinc-950 font-display">{k.label}</h2>
                    <p className="text-xs font-mono text-zinc-500">
                      {k.keyPrefix} · {k.baseUrl}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {isHealthy ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {k.status}
                      </span>
                    )}
                    {k.latencyMs !== null && (
                      <span className="text-[11px] font-mono text-zinc-400">{k.latencyMs}ms</span>
                    )}
                  </div>
                </div>

                {/* Primary Balance & Time Remaining Box */}
                {isHealthy || isOverLimit ? (
                  <>
                    <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-[#FAF9F7] border border-zinc-200/80">
                      <div>
                        <span className="text-[11px] font-medium text-zinc-500 block">Remaining Quota</span>
                        <span className="text-xl font-bold font-display text-emerald-700 tabular-nums">
                          {k.remainingPercent.toFixed(1)}%
                        </span>
                        <span className="text-[11px] text-zinc-500 block tabular-nums">
                          {formatTokens(k.remainingTokens)} / {formatTokens(k.limitTokens)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-medium text-zinc-500 block">Time Remaining</span>
                        <span className="text-xl font-bold font-display text-zinc-950 tabular-nums">
                          {formatCountdown(k.windowResetAt, nowMs)}
                        </span>
                        <span className="text-[11px] text-zinc-500 block">
                          {k.windowActive ? 'Window active' : 'Waiting for usage'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-medium text-zinc-500 block">Used in Window</span>
                        <span className="text-xl font-bold font-display text-amber-600 tabular-nums">
                          {k.usagePercent.toFixed(1)}%
                        </span>
                        <span className="text-[11px] text-zinc-500 block tabular-nums">
                          {formatTokens(k.consumedTokens)} tokens
                        </span>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-zinc-500 tabular-nums">
                        <span>Window Usage ({k.usagePercent.toFixed(1)}% used)</span>
                        <span>{k.remainingPercent.toFixed(1)}% remaining</span>
                      </div>
                      <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            k.usagePercent >= 90
                              ? 'bg-rose-500'
                              : k.usagePercent >= 70
                              ? 'bg-amber-500'
                              : 'bg-[#6D28D9]'
                          }`}
                          style={{ width: `${Math.min(100, k.usagePercent)}%` }}
                        />
                      </div>
                    </div>

                    {/* Secondary Metadata */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                      <div className="p-2.5 rounded-lg border border-zinc-100 bg-white">
                        <span className="text-[11px] text-zinc-500 block">Rate Limit</span>
                        <span className="font-semibold text-zinc-900 tabular-nums">
                          {k.rateLimitRpm ? `${k.rateLimitRpm} RPM` : '—'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg border border-zinc-100 bg-white">
                        <span className="text-[11px] text-zinc-500 block">24h Requests</span>
                        <span className="font-semibold text-zinc-900 tabular-nums">
                          {(k.last24hRequests || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg border border-zinc-100 bg-white">
                        <span className="text-[11px] text-zinc-500 block">Total Requests</span>
                        <span className="font-semibold text-zinc-900 tabular-nums">
                          {(k.totalRequests || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg border border-zinc-100 bg-white">
                        <span className="text-[11px] text-zinc-500 block">Key Expires</span>
                        <span className="font-semibold text-zinc-900 tabular-nums">
                          {k.expiresAt ? new Date(k.expiresAt).toLocaleDateString() : 'Never'}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900">
                    {k.error || 'Key not configured or unreachable.'}
                  </div>
                )}

                {/* Expandable By-Model & Recent Logs */}
                {(modelEntries.length > 0 || (k.recentLogs && k.recentLogs.length > 0)) && (
                  <div className="border-t border-zinc-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setExpandedSlot(isExpanded ? null : k.slot)}
                      className="w-full flex items-center justify-between text-xs font-medium text-zinc-700 hover:text-zinc-950 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[#6D28D9]" />
                        Model Breakdown &amp; Recent Upstream Logs ({modelEntries.length} models, {k.recentLogs?.length || 0} logs)
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {isExpanded && (
                      <div className="mt-3 space-y-3">
                        {modelEntries.length > 0 && (
                          <div className="rounded-xl border border-zinc-200 overflow-hidden">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-[#FAF9F7] border-b border-zinc-200">
                                <tr>
                                  <th className="px-3 py-2">Model</th>
                                  <th className="px-3 py-2 text-right">Requests</th>
                                  <th className="px-3 py-2 text-right">Tokens</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-zinc-100">
                                {modelEntries.map(([modelName, stats]: [string, any]) => (
                                  <tr key={modelName}>
                                    <td className="px-3 py-2 font-mono text-zinc-900">{modelName}</td>
                                    <td className="px-3 py-2 text-right tabular-nums text-zinc-600">
                                      {stats?.requests ?? stats?.count ?? '—'}
                                    </td>
                                    <td className="px-3 py-2 text-right tabular-nums text-zinc-900 font-medium">
                                      {typeof stats?.tokens === 'number'
                                        ? formatTokens(stats.tokens)
                                        : typeof stats?.totalTokens === 'number'
                                        ? formatTokens(stats.totalTokens)
                                        : '—'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {k.recentLogs && k.recentLogs.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-semibold text-zinc-500">Recent Upstream Logs</p>
                            <div className="max-h-48 overflow-y-auto rounded-xl border border-zinc-200 divide-y divide-zinc-100 text-[11px] font-mono">
                              {k.recentLogs.map((log: any, idx: number) => (
                                <div key={idx} className="px-3 py-2 flex items-center justify-between gap-2">
                                  <span className="text-zinc-900 truncate">{log.model || 'unknown'}</span>
                                  <span className="text-zinc-500 shrink-0 tabular-nums">
                                    {log.tokens ? `${formatTokens(log.tokens)} tok` : ''} {log.status || ''}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Card Footer Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                  <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                    <Cpu className="w-3.5 h-3.5" />
                    Last used: {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : '—'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openUpdateModal(k)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-[#FAF9F7] text-xs font-medium text-zinc-800 transition-colors cursor-pointer"
                  >
                    <Key className="w-3.5 h-3.5 text-[#6D28D9]" />
                    <span>{k.status === 'UNCONFIGURED' ? 'Add Key' : 'Update Key'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / UPDATE OPUSMAX KEY MODAL */}
      {modalKey && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-zinc-950 font-display">
                  {modalKey.status === 'UNCONFIGURED' ? 'Add' : 'Update'} {modalKey.label}
                </h3>
                <p className="text-xs text-zinc-500">Validates directly against OpusMax `/api/key-status` before saving.</p>
              </div>
              <button
                type="button"
                onClick={() => setModalKey(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-zinc-700 block mb-1">Upstream Base URL</label>
                <input
                  type="text"
                  value={baseUrlInput}
                  onChange={(e) => setBaseUrlInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-zinc-200 rounded-xl bg-[#FAF9F7] focus:outline-none focus:border-[#6D28D9]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-zinc-700 block mb-1">OpusMax API Key</label>
                <div className="relative">
                  <input
                    type={showSecret ? 'text' : 'password'}
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    placeholder="sk-..."
                    className="w-full pl-3 pr-9 py-2 text-xs font-mono border border-zinc-200 rounded-xl bg-white focus:outline-none focus:border-[#6D28D9]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                  >
                    {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {validationResult && (
                <div
                  className={`p-3 rounded-xl text-xs border ${
                    validationResult.valid
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {validationResult.valid ? (
                    <div className="space-y-1">
                      <p className="font-semibold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Valid OpusMax Key ({validationResult.latencyMs}ms)
                      </p>
                      <p>
                        Plan: {validationResult.planName} · Remaining: {validationResult.remainingPercent}%
                      </p>
                    </div>
                  ) : (
                    <p>{validationResult.error}</p>
                  )}
                </div>
              )}

              {saveMessage && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                  {saveMessage}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleValidate}
                disabled={validating || !keyInput.trim()}
                className="ui-button-secondary text-xs px-3 disabled:opacity-50"
              >
                {validating ? 'Testing...' : 'Test Key'}
              </button>
              <button
                type="button"
                onClick={handleSaveKey}
                disabled={saving || !keyInput.trim()}
                className="ui-button-brand text-xs px-4 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save & Activate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOpusMaxLive;
