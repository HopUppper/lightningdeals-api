import React, { useState, useEffect } from 'react';
import {
  Server,
  Zap,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Coins,
  Send,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Key,
  Eye,
  EyeOff,
  X,
  Check,
  Trash2,
  Plus,
} from 'lucide-react';
import { adminFetch } from '../../utils/api';

interface ScaleMaxKeyTelemetry {
  keyIndex: number;
  role: string;
  shortRole: string;
  description: string;
  keyPrefix: string;
  status: 'HEALTHY' | 'ERROR' | 'SUPERSEDED' | 'UNCONFIGURED' | 'UNREACHABLE';
  statusCode?: number;
  latencyMs: number | null;
  vendorLabel?: string;
  mode?: string;
  providerScope?: string;
  rpmLimit?: number;
  creditsBalanceUsd?: number;
  totalPurchasedUsd?: number;
  lifetimeSpendUsd?: number;
  todaySpendUsd?: number;
  requestsTotal?: number;
  requestsToday?: number | null;
  tokensInput?: number;
  tokensOutput?: number;
  tokensTotal?: number;
  tokensPurchased?: number | null;
  tokensRemaining?: number | null;
  targetModels: string;
  endpoint: string;
  modelsCount: number;
  models: string[];
  modelDetails?: Array<{
    id: string;
    ownedBy?: string | null;
    contextWindow?: number | null;
    inputPrice?: number | string | null;
    outputPrice?: number | string | null;
    cachedPrice?: number | string | null;
  }>;
  error?: string;
  rawSummary?: any;
}

export const AdminScaleMaxLive: React.FC = () => {
  const [keys, setKeys] = useState<ScaleMaxKeyTelemetry[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());
  const [autoRefreshSecs, setAutoRefreshSecs] = useState<number>(3);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [clearingKeys, setClearingKeys] = useState(false);

  // Selected key tab (null until the admin clicks a key tab!)
  const [selectedKeyIndex, setSelectedKeyIndex] = useState<number | null>(null);
  const [showModelsList, setShowModelsList] = useState<boolean>(false);

  // Live Test Inference State
  const [testKeyIndex, setTestKeyIndex] = useState<number>(1);
  const [testModel, setTestModel] = useState<string>('claude-sonnet-5.5');
  const [testPrompt, setTestPrompt] = useState<string>('Say hello in 3 words');
  const [testingInference, setTestingInference] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<any | null>(null);

  // Key Add / Update Modal State
  const [updateModalKey, setUpdateModalKey] = useState<ScaleMaxKeyTelemetry | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [showKeySecret, setShowKeySecret] = useState(false);
  const [validatingKey, setValidatingKey] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    latencyMs?: number;
    modelsCount?: number;
    keyLabel?: string;
    mode?: string;
    rpmLimit?: number | null;
    creditsBalanceUsd?: number;
    tokensRemaining?: number | null;
    error?: string;
  } | null>(null);
  const [savingKey, setSavingKey] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [removingKeyIndex, setRemovingKeyIndex] = useState<number | null>(null);

  const fetchLiveStatus = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await adminFetch('/api/admin/providers/scalemax/live-status');
      if (res.ok) {
        const data = await res.json();
        setKeys(data.keys || []);
        setLastRefreshedAt(new Date());
      }
    } catch (err) {
      console.error('Failed to fetch ScaleMax live telemetry:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLiveStatus(false);
  }, []);

  useEffect(() => {
    if (autoRefreshSecs <= 0) return;
    const interval = setInterval(() => {
      fetchLiveStatus(true);
    }, autoRefreshSecs * 1000);
    return () => clearInterval(interval);
  }, [autoRefreshSecs]);

  const handleOpenUpdateModal = (k: ScaleMaxKeyTelemetry) => {
    setUpdateModalKey(k);
    setKeyInput('');
    setShowKeySecret(false);
    setValidationResult(null);
    setSaveSuccessMsg(null);
  };

  const handleValidateKey = async () => {
    if (!keyInput.trim()) return;
    setValidatingKey(true);
    setValidationResult(null);
    try {
      const res = await adminFetch('/api/admin/providers/scalemax/validate-key', {
        method: 'POST',
        body: JSON.stringify({
          apiKey: keyInput.trim(),
          keyIndex: updateModalKey?.keyIndex,
        }),
      });
      const data = await res.json();
      setValidationResult(data);
    } catch (err: any) {
      setValidationResult({ valid: false, error: err.message || 'Validation request failed' });
    } finally {
      setValidatingKey(false);
    }
  };

  const handleSaveKey = async () => {
    if (!updateModalKey || !keyInput.trim()) return;
    setSavingKey(true);
    setSaveSuccessMsg(null);
    try {
      const res = await adminFetch('/api/admin/providers/scalemax/update-key', {
        method: 'POST',
        body: JSON.stringify({
          keyIndex: updateModalKey.keyIndex,
          apiKey: keyInput.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSaveSuccessMsg(`Key #${updateModalKey.keyIndex} saved and activated.`);
        await fetchLiveStatus(true);
        setTimeout(() => {
          setUpdateModalKey(null);
        }, 900);
      } else {
        setValidationResult({ valid: false, error: data.error?.message || 'Failed to save key' });
      }
    } catch (err: any) {
      setValidationResult({ valid: false, error: err.message || 'Network error saving key' });
    } finally {
      setSavingKey(false);
    }
  };

  const handleClearAllKeys = async () => {
    if (!window.confirm('Remove all stored ScaleMax keys from the backend and website? You can re-enter them anytime.')) {
      return;
    }
    setClearingKeys(true);
    try {
      const res = await adminFetch('/api/admin/providers/scalemax/clear-keys', { method: 'POST' });
      if (res.ok) {
        setSelectedKeyIndex(null);
        await fetchLiveStatus(false);
      }
    } catch (err) {
      console.error('Failed to clear ScaleMax keys:', err);
    } finally {
      setClearingKeys(false);
    }
  };

  const handleRemoveSingleKey = async (keyIndex: number) => {
    if (!window.confirm(`Remove Key #${keyIndex} from the active ScaleMax pool?`)) return;
    setRemovingKeyIndex(keyIndex);
    try {
      const res = await adminFetch('/api/admin/providers/scalemax/remove-key', {
        method: 'POST',
        body: JSON.stringify({ keyIndex }),
      });
      if (res.ok) {
        if (selectedKeyIndex === keyIndex) setSelectedKeyIndex(null);
        await fetchLiveStatus(false);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error?.message || 'Failed to remove key');
      }
    } catch (err: any) {
      alert(err.message || 'Network error');
    } finally {
      setRemovingKeyIndex(null);
    }
  };

  const handleOpenAddKeyModal = () => {
    handleOpenUpdateModal({
      keyIndex: 'new' as any,
      role: 'New ScaleMax Key',
      shortRole: 'New Key',
      description: 'Add an additional ScaleMax master key to the always-active pool.',
      keyPrefix: 'Not Configured',
      status: 'UNCONFIGURED',
      latencyMs: 0,
      targetModels: 'Auto-detected on entry',
      endpoint: 'https://api.scalemax.pro/v1',
      modelsCount: 0,
      models: [],
    });
  };

  const handleTestInference = async () => {
    setTestingInference(true);
    setTestResult(null);
    try {
      const res = await adminFetch('/api/admin/providers/scalemax/test-inference', {
        method: 'POST',
        body: JSON.stringify({
          keyIndex: testKeyIndex,
          model: testModel,
          prompt: testPrompt,
        }),
      });
      const data = await res.json();
      setTestResult(data);
    } catch (err: any) {
      setTestResult({ error: err.message });
    } finally {
      setTestingInference(false);
    }
  };

  const activeKeysCount = keys.filter((k) => k.status === 'HEALTHY').length;
  const totalModelsCount = keys.reduce((acc, k) => acc + (k.modelsCount || 0), 0);
  const totalBalanceUsd = keys.reduce((acc, k) => acc + (Number(k.creditsBalanceUsd) || 0), 0);
  const totalTodaySpendUsd = keys.reduce((acc, k) => acc + (Number(k.todaySpendUsd) || 0), 0);
  const totalLifetimeSpendUsd = keys.reduce((acc, k) => acc + (Number(k.lifetimeSpendUsd) || 0), 0);
  const totalRequestsAll = keys.reduce((acc, k) => acc + (Number(k.requestsTotal) || 0), 0);
  const totalTokensUsed = keys.reduce(
    (acc, k) => acc + (Number(k.tokensTotal) || (Number(k.tokensInput) || 0) + (Number(k.tokensOutput) || 0)),
    0
  );
  const hasExplicitRemainingTokens = keys.some((k) => k.tokensRemaining !== null && k.tokensRemaining !== undefined);
  const totalTokensRemaining = keys.reduce((acc, k) => acc + (Number(k.tokensRemaining) || 0), 0);

  const formatCompactTokens = (num: number) => {
    if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2)}B`;
    if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
    if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
    return num.toLocaleString();
  };

  const selectedKey = keys.find((k) => k.keyIndex === selectedKeyIndex) || null;

  const getKeyTypeInfo = (k: ScaleMaxKeyTelemetry) => {
    if (k.status === 'UNCONFIGURED') {
      return { label: 'Not Configured', isCredit: false, cls: 'bg-zinc-100 text-zinc-500 border-zinc-200' };
    }
    const mode = (k.mode || '').toLowerCase();
    if (mode === 'token') {
      return { label: 'Token Key', isCredit: false, cls: 'bg-violet-50 text-[#6D28D9] border-violet-200' };
    }
    return { label: 'Credit Key', isCredit: true, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  };

  const getKeyBalanceDisplay = (k: ScaleMaxKeyTelemetry) => {
    if (k.status === 'UNCONFIGURED') return '—';
    if (k.status !== 'HEALTHY') return k.status;
    const mode = (k.mode || '').toLowerCase();
    if (mode === 'token') {
      if (k.tokensRemaining !== null && k.tokensRemaining !== undefined) {
        return `${formatCompactTokens(k.tokensRemaining)} tokens`;
      }
      return `${formatCompactTokens(k.tokensTotal || 0)} used`;
    }
    return `$${Number(k.creditsBalanceUsd || 0).toFixed(2)}`;
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* HEADER WITH LIVE AUTO-REFRESH & CLEAR KEYS */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-violet-50 border border-violet-200/70 text-[#6D28D9]">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold text-zinc-950 tracking-tight font-display">
                  ScaleMax Live Keys
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live · {lastRefreshedAt.toLocaleTimeString()}
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">
                Click any key tab below to inspect its full live balance, usage stats, and supported models.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
            onClick={handleOpenAddKeyModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-violet-200 bg-violet-50 hover:bg-violet-100 text-[#6D28D9] text-xs font-semibold transition-colors cursor-pointer"
            title="Add another ScaleMax master key"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Key</span>
          </button>

          <button
            type="button"
            onClick={() => fetchLiveStatus(false)}
            disabled={isRefreshing}
            className="ui-button-primary text-xs px-3.5 gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>

          {activeKeysCount > 0 && (
            <button
              type="button"
              onClick={handleClearAllKeys}
              disabled={clearingKeys}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{clearingKeys ? 'Removing...' : 'Remove All Keys'}</span>
            </button>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/* TOP REMAINING BALANCE & CAPACITY STRIP (ALWAYS ON TOP)       */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-emerald-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Remaining Credits (USD)</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-display text-emerald-700 tabular-nums tracking-tight">
            ${totalBalanceUsd.toFixed(2)}
          </div>
          <p className="text-xs text-zinc-500 tabular-nums">
            Today: ${totalTodaySpendUsd.toFixed(4)} · Lifetime: ${totalLifetimeSpendUsd.toFixed(2)}
          </p>
        </div>

        <div className="bg-white border border-violet-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>{hasExplicitRemainingTokens ? 'Remaining Tokens' : 'Tokens Consumed'}</span>
            <Coins className="w-4 h-4 text-[#6D28D9]" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-display text-zinc-950 tabular-nums tracking-tight">
            {hasExplicitRemainingTokens ? formatCompactTokens(totalTokensRemaining) : formatCompactTokens(totalTokensUsed)}
          </div>
          <p className="text-xs text-zinc-500 tabular-nums">
            {hasExplicitRemainingTokens
              ? `Consumed: ${formatCompactTokens(totalTokensUsed)} · ${totalRequestsAll.toLocaleString()} reqs`
              : `${totalRequestsAll.toLocaleString()} upstream requests`}
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Active ScaleMax Keys</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-display text-zinc-950 tabular-nums tracking-tight">
            {activeKeysCount} / {keys.length}
          </div>
          <p className="text-xs text-zinc-500">Live connected keys</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Models Supported</span>
            <Sparkles className="w-4 h-4 text-[#6D28D9]" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-display text-zinc-950 tabular-nums tracking-tight">
            {totalModelsCount}
          </div>
          <p className="text-xs text-zinc-500">
            Auto-syncing every {autoRefreshSecs > 0 ? `${autoRefreshSecs}s` : 'manual'}
          </p>
        </div>
      </div>

      {/* ============================================================ */}
      {/* KEY TABS (NAME, MODELS SUPPORTED, TOKEN/CREDIT, BALANCE)     */}
      {/* ============================================================ */}
      {loading && keys.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center text-sm text-zinc-500">
          Loading ScaleMax keys...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {keys.map((k) => {
            const typeInfo = getKeyTypeInfo(k);
            const balanceText = getKeyBalanceDisplay(k);
            const isSelected = selectedKeyIndex === k.keyIndex;

            return (
              <div
                key={k.keyIndex}
                onClick={() => {
                  setSelectedKeyIndex(isSelected ? null : k.keyIndex);
                  setShowModelsList(false);
                }}
                className={`bg-white rounded-2xl border p-5 transition-all cursor-pointer flex flex-col justify-between space-y-4 ${
                  isSelected
                    ? 'border-[#6D28D9] ring-2 ring-violet-500/15 shadow-sm'
                    : 'border-zinc-200 hover:border-zinc-300 shadow-[0_1px_2px_rgba(24,24,27,0.04)]'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Row: Key Name + Token/Credit Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-zinc-400">Key #{k.keyIndex}</p>
                      <h2 className="text-base font-bold text-zinc-950 font-display">
                        {k.vendorLabel || k.shortRole}
                      </h2>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${typeInfo.cls}`}>
                      {typeInfo.label}
                    </span>
                  </div>

                  {/* Models Supported */}
                  <div className="text-xs text-zinc-600">
                    <span className="text-zinc-400">Models: </span>
                    <span className="font-medium text-zinc-800">{k.targetModels}</span>
                    {k.modelsCount > 0 && (
                      <span className="ml-1.5 text-[11px] text-[#6D28D9] font-semibold">
                        ({k.modelsCount})
                      </span>
                    )}
                  </div>
                </div>

                {/* Current Balance + Action */}
                <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-zinc-400 block">Current Balance</span>
                    <span className="text-lg font-bold font-display text-zinc-950 tabular-nums">
                      {balanceText}
                    </span>
                  </div>

                  {k.status === 'UNCONFIGURED' ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenUpdateModal(k);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      + Enter Key
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-[#6D28D9]">
                      {isSelected ? 'Hide details ↑' : 'View details ↓'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ============================================================ */}
      {/* EXPANDED DETAILS (ONLY SHOWN AFTER CLICKING A KEY TAB)       */}
      {/* ============================================================ */}
      {selectedKey && (
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-[0_1px_2px_rgba(24,24,27,0.04)] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold text-zinc-950 font-display">
                  Key #{selectedKey.keyIndex} — {selectedKey.vendorLabel || selectedKey.shortRole}
                </h3>
                {selectedKey.status === 'HEALTHY' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {selectedKey.status}
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">{selectedKey.description}</p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleOpenUpdateModal(selectedKey)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-medium cursor-pointer"
              >
                <Key className="w-3.5 h-3.5" />
                <span>{selectedKey.status === 'UNCONFIGURED' ? 'Enter Key' : 'Update Key'}</span>
              </button>
              {selectedKey.status !== 'UNCONFIGURED' && (
                <button
                  type="button"
                  disabled={removingKeyIndex === selectedKey.keyIndex}
                  onClick={() => handleRemoveSingleKey(selectedKey.keyIndex)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{removingKeyIndex === selectedKey.keyIndex ? 'Removing...' : 'Remove Key'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedKeyIndex(null)}
                className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                title="Close details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {selectedKey.error && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {selectedKey.error}
            </div>
          )}

          {/* Detailed Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#FAF9F7] border border-zinc-200/70">
              <span className="text-[11px] text-zinc-500 block">Prefix</span>
              <span className="font-mono font-semibold text-zinc-900">{selectedKey.keyPrefix}</span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9F7] border border-zinc-200/70">
              <span className="text-[11px] text-zinc-500 block">Upstream Mode</span>
              <span className="font-semibold text-zinc-900 uppercase">{selectedKey.mode || '—'}</span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9F7] border border-zinc-200/70">
              <span className="text-[11px] text-zinc-500 block">Purchased (USD)</span>
              <span className="font-semibold text-zinc-900 tabular-nums">
                ${Number(selectedKey.totalPurchasedUsd || 0).toFixed(2)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9F7] border border-zinc-200/70">
              <span className="text-[11px] text-zinc-500 block">Today / Lifetime</span>
              <span className="font-semibold text-zinc-900 tabular-nums">
                ${Number(selectedKey.todaySpendUsd || 0).toFixed(3)} / ${Number(selectedKey.lifetimeSpendUsd || 0).toFixed(2)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9F7] border border-zinc-200/70">
              <span className="text-[11px] text-zinc-500 block">Tokens (In / Out)</span>
              <span className="font-semibold text-zinc-900 tabular-nums">
                {formatCompactTokens(selectedKey.tokensInput || 0)} / {formatCompactTokens(selectedKey.tokensOutput || 0)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9F7] border border-zinc-200/70">
              <span className="text-[11px] text-zinc-500 block">RPM / Latency</span>
              <span className="font-semibold text-zinc-900 tabular-nums">
                {selectedKey.rpmLimit || '—'} RPM · {selectedKey.latencyMs !== null ? `${selectedKey.latencyMs}ms` : '—'}
              </span>
            </div>
          </div>

          {/* Supported Models List */}
          {selectedKey.models && selectedKey.models.length > 0 && (
            <div className="border-t border-zinc-100 pt-4 space-y-3">
              <button
                type="button"
                onClick={() => setShowModelsList(!showModelsList)}
                className="flex items-center justify-between w-full text-xs font-semibold text-[#6D28D9] cursor-pointer"
              >
                <span>
                  {showModelsList
                    ? 'Hide Supported Models'
                    : `Show All ${selectedKey.models.length} Supported Models`}
                </span>
                {showModelsList ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showModelsList && (
                <div className="rounded-xl border border-zinc-200 overflow-hidden max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF9F7] border-b border-zinc-200 sticky top-0">
                      <tr>
                        <th className="px-3 py-2">Model ID</th>
                        <th className="px-3 py-2">Owner</th>
                        <th className="px-3 py-2 text-right">Context</th>
                        <th className="px-3 py-2 text-right">Input / 1M</th>
                        <th className="px-3 py-2 text-right">Output / 1M</th>
                        <th className="px-3 py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 bg-white">
                      {(selectedKey.modelDetails && selectedKey.modelDetails.length > 0
                        ? selectedKey.modelDetails
                        : selectedKey.models.map((id) => ({ id }))
                      ).map((m: any) => (
                        <tr key={m.id}>
                          <td className="px-3 py-2 font-mono text-zinc-900">{m.id}</td>
                          <td className="px-3 py-2 text-zinc-500">{m.ownedBy || '—'}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-zinc-600">
                            {m.contextWindow ? `${Math.round(Number(m.contextWindow) / 1000)}K` : '—'}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-zinc-700">
                            {m.inputPrice !== null && m.inputPrice !== undefined ? `$${m.inputPrice}` : '—'}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-zinc-700">
                            {m.outputPrice !== null && m.outputPrice !== undefined ? `$${m.outputPrice}` : '—'}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setTestKeyIndex(selectedKey.keyIndex);
                                setTestModel(m.id);
                              }}
                              className="text-[11px] font-medium text-[#6D28D9] hover:underline cursor-pointer"
                            >
                              Test
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Live Test Inference Console inside Selected Key Details */}
          {selectedKey.status === 'HEALTHY' && (
            <div className="border-t border-zinc-100 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-zinc-900 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#6D28D9]" />
                  <span>Quick Live Ping Test (Key #{selectedKey.keyIndex})</span>
                </h4>
                <span className="text-[11px] font-mono text-zinc-400">{selectedKey.endpoint}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={testModel}
                  onChange={(e) => setTestModel(e.target.value)}
                  placeholder="Model ID"
                  className="px-3 py-2 text-xs font-mono border border-zinc-200 rounded-xl bg-[#FAF9F7] focus:outline-none focus:border-[#6D28D9]"
                />
                <input
                  type="text"
                  value={testPrompt}
                  onChange={(e) => setTestPrompt(e.target.value)}
                  placeholder="Test prompt"
                  className="px-3 py-2 text-xs font-mono border border-zinc-200 rounded-xl bg-[#FAF9F7] focus:outline-none focus:border-[#6D28D9]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setTestKeyIndex(selectedKey.keyIndex);
                    handleTestInference();
                  }}
                  disabled={testingInference}
                  className="ui-button-primary text-xs px-4 gap-2 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{testingInference ? 'Pinging...' : 'Send Test'}</span>
                </button>
              </div>

              {testResult && (
                <pre className="p-3 rounded-xl bg-zinc-950 text-emerald-300 text-[11px] font-mono overflow-x-auto max-h-48">
                  {JSON.stringify(testResult, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* ADD / UPDATE MASTER KEY MODAL                                */}
      {/* ============================================================ */}
      {updateModalKey && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-xl border border-zinc-200">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-violet-50 text-[#6D28D9]">
                    <Key className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-bold text-zinc-950 font-display">
                    {updateModalKey.status === 'UNCONFIGURED' ? 'Enter ScaleMax Key' : 'Update ScaleMax Key'}
                  </h3>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-50 text-[#6D28D9] font-semibold border border-violet-200">
                    Key #{updateModalKey.keyIndex}
                  </span>
                </div>
                <p className="text-xs text-zinc-500">{updateModalKey.role}</p>
              </div>
              <button
                type="button"
                onClick={() => setUpdateModalKey(null)}
                className="text-zinc-400 hover:text-zinc-900 p-1.5 rounded-lg hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF9F7] border border-zinc-200 flex items-center justify-between text-xs font-mono">
              <span className="text-zinc-500">Current Key Prefix:</span>
              <strong className="text-zinc-900">{updateModalKey.keyPrefix}</strong>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-zinc-900">ScaleMax API Key *</label>
              <div className="relative">
                <input
                  type={showKeySecret ? 'text' : 'password'}
                  value={keyInput}
                  onChange={(e) => {
                    setKeyInput(e.target.value);
                    setValidationResult(null);
                  }}
                  placeholder="sm_live_..."
                  className="w-full pl-3 pr-24 py-2.5 text-xs bg-[#FAF9F7] border border-zinc-200 rounded-xl text-zinc-950 font-mono focus:border-[#6D28D9] focus:bg-white focus:outline-none"
                  autoFocus
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowKeySecret(!showKeySecret)}
                    className="p-1.5 text-zinc-500 hover:text-zinc-900 rounded-md"
                    title={showKeySecret ? 'Hide Key' : 'Show Key'}
                  >
                    {showKeySecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const clip = await navigator.clipboard.readText();
                        if (clip) {
                          setKeyInput(clip.trim());
                          setValidationResult(null);
                        }
                      } catch {}
                    }}
                    className="px-2 py-1 text-[10px] font-semibold text-[#6D28D9] bg-violet-50 hover:bg-violet-100 rounded border border-violet-200"
                  >
                    Paste
                  </button>
                </div>
              </div>
            </div>

            {validationResult && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                  validationResult.valid
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  {validationResult.valid ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        Discovered: {validationResult.keyLabel || 'ScaleMax Key'} ·{' '}
                        {validationResult.mode === 'token' ? 'Token Key' : 'Credit Key'}
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>{validationResult.error}</span>
                    </>
                  )}
                </div>
                {validationResult.valid && (
                  <p className="text-[11px] text-emerald-800 pl-5.5 tabular-nums">
                    Balance: ${Number(validationResult.creditsBalanceUsd || 0).toFixed(2)}
                    {validationResult.tokensRemaining != null ? ` · ${formatCompactTokens(validationResult.tokensRemaining)} tokens` : ''}
                    {` · ${validationResult.modelsCount || 0} models`}
                    {validationResult.rpmLimit ? ` · ${validationResult.rpmLimit} RPM` : ''}
                    {` · ${validationResult.latencyMs}ms`}
                  </p>
                )}
              </div>
            )}

            {saveSuccessMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>{saveSuccessMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
              <button
                type="button"
                onClick={handleValidateKey}
                disabled={!keyInput.trim() || validatingKey || savingKey}
                className="ui-button-secondary text-xs px-3.5 gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${validatingKey ? 'animate-spin' : ''}`} />
                <span>{validatingKey ? 'Testing...' : 'Test Connection'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUpdateModalKey(null)}
                  disabled={savingKey}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveKey}
                  disabled={!keyInput.trim() || savingKey}
                  className="ui-button-brand text-xs px-4 gap-1.5 disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{savingKey ? 'Saving...' : 'Save & Activate'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminScaleMaxLive;
