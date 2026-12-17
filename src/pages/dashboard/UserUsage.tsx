import React, { useState, useEffect } from 'react';
import {
  Activity,
  Clock,
  ShieldCheck,
  FileText,
  Zap,
  RefreshCw,
  BarChart2,
  CheckCircle2,
  ArrowUpRight,
  Check,
  AlertCircle,
  Receipt,
  Layers,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Wrench,
} from 'lucide-react';
import { userFetch } from '../../utils/api';
import { ErrorSolutionModal } from '../../components/ErrorSolutionModal';
import { getFriendlyError, FriendlyErrorInfo } from '../../utils/friendlyErrors';

export const UserUsage: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingTx, setLoadingTx] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'requests' | 'ledger' | 'transactions'>('requests');
  const [timeLeft, setTimeLeft] = useState<string>('00:00:00');
  const [selectedSolution, setSelectedSolution] = useState<{
    error: FriendlyErrorInfo;
    rawEvent?: any;
  } | null>(null);

  // Pagination for Requests
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const loadStats = async () => {
    try {
      const res = await userFetch('/api/user/usage?limit=50&offset=0');
      if (res.ok) {
        setStats(await res.json());
      } else {
        setError('Unable to load your account telemetry data.');
      }
    } catch (e) {
      setError('Unable to load your account telemetry data.');
    } finally {
      setLoading(false);
    }
  };

  const loadTransactions = async () => {
    setLoadingTx(true);
    try {
      const res = await userFetch('/api/user/transactions?limit=50');
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
      }
    } catch (e) {
      console.warn('Failed to fetch transactions:', e);
    } finally {
      setLoadingTx(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    if (activeTab === 'transactions') {
      loadTransactions();
    }
  }, [activeTab]);

  // 5-Hour Rolling Window Live Countdown derived strictly from authoritative backend nextResetTime
  useEffect(() => {
    let hasRefetched = false;

    const interval = setInterval(() => {
      const now = new Date();
      const rawReset = stats?.nextResetTime || stats?.nextResetIso;

      if (rawReset) {
        const nextWindow = new Date(rawReset);
        const diff = nextWindow.getTime() - now.getTime();

        if (diff <= 0) {
          setTimeLeft('00:00:00');
          if (!hasRefetched) {
            hasRefetched = true;
            loadStats();
          }
        } else {
          hasRefetched = false;
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);

          setTimeLeft(
            `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
          );
        }
      } else {
        setTimeLeft('05:00:00');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [stats]);

  const formatTokens = (val: string | number) => {
    const num = Number(val || 0);
    if (num >= 1000000000) return `${(num / 1000000000).toFixed(2)}B`;
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toLocaleString();
  };

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3 font-mono text-xs">
        <div className="w-6 h-6 border-2 border-violet-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-[#64607d]">Synchronizing account usage ledger...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="bg-white p-8 rounded-3xl border border-[#ede8e1] shadow-2xs text-center space-y-4 max-w-lg mx-auto">
        <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
        <h3 className="text-sm font-bold text-[#1e1b2e]">{error || 'Unable to load account usage'}</h3>
        <button
          type="button"
          onClick={loadStats}
          className="ui-button-secondary text-xs px-4 py-2 font-bold cursor-pointer"
        >
          Retry Sync
        </button>
      </div>
    );
  }

  const isCreditPlan = stats?.billingType === 'credit' || Boolean(stats?.hasCreditKey);
  const keyUsages: any[] = Array.isArray(stats?.keyUsages) ? stats.keyUsages : [];

  const formatCountdownFrom = (resetIso?: string | null) => {
    if (!resetIso) return timeLeft;
    const diff = new Date(resetIso).getTime() - Date.now();
    if (Number.isNaN(diff) || diff <= 0) return '00:00:00';
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const recentRequests: any[] = stats?.recentRequests || [];
  const creditLedgers: any[] = stats?.creditLedgerEntries || [];
  const tokenLedgers: any[] = stats?.ledgerEntries || [];

  const avgLatency = recentRequests.length > 0
    ? `${Math.round(recentRequests.reduce((acc: number, r: any) => acc + (Number(r.latencyMs) || 0), 0) / recentRequests.length)}ms`
    : '—';
  const successfulReqs = recentRequests.filter((r: any) => r.statusCode >= 200 && r.statusCode < 400).length;
  const successRate = recentRequests.length > 0
    ? `${((successfulReqs / recentRequests.length) * 100).toFixed(1)}%`
    : '—';

  // Slice requests for client-side pagination
  const totalPages = Math.ceil(recentRequests.length / pageSize) || 1;
  const paginatedRequests = recentRequests.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6 font-sans pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B] tracking-tight">
            Usage &amp; Quota
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Live usage metrics tailored to your active key type, plus recent request logs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            loadStats();
            if (activeTab === 'transactions') loadTransactions();
          }}
          className="ui-button-secondary text-xs px-4 gap-2 shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#6D28D9]" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Per-Key Type-Isolated Usage Cards */}
      {keyUsages.length === 0 ? (
        <div className="bg-white p-8 rounded-2xl border border-zinc-200 text-center space-y-2">
          <p className="font-display text-lg font-bold text-zinc-950">No active API keys yet</p>
          <p className="text-xs text-zinc-500">Purchase a plan to activate your key and view live usage here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {keyUsages.map((ku: any) => {
            const isWindow = ku.billingType === 'window';
            const isCredit = ku.billingType === 'credit';
            const isToken = ku.billingType === 'token';

            const wLimit = Number(ku.windowAllowance || 0);
            const wUsed = Number(ku.windowTokensUsed || 0);
            const wRemaining = Number(ku.windowTokensRemaining ?? Math.max(0, wLimit - wUsed));
            const wPct = wLimit > 0 ? Math.min(100, Math.round((wUsed / wLimit) * 100)) : 0;

            const tLimit = Number(ku.purchasedTokens || 0);
            const tUsed = Number(ku.tokensUsed || 0);
            const tRemaining = Number(ku.tokensRemaining ?? Math.max(0, tLimit - tUsed));
            const tPct = tLimit > 0 ? Math.min(100, Math.round((tUsed / tLimit) * 100)) : 0;

            const cGranted = Number(ku.totalCreditsGrantedUsd || 0);
            const cUsed = Number(ku.totalCreditsUsedUsd || 0);
            const cPending = Number(ku.creditBalanceUsd || 0);
            const cPct = cGranted > 0 ? Math.min(100, Math.round((cUsed / cGranted) * 100)) : 0;

            return (
              <div key={ku.id} className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-[0_1px_2px_rgba(24,24,27,0.04)] space-y-5">
                {/* Key Card Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-4">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-display text-lg font-bold text-zinc-950">
                        {ku.plan || ku.name}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          isCredit
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isToken
                            ? 'bg-violet-50 text-[#6D28D9] border-violet-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {isCredit ? 'API Credit Plan' : isToken ? 'Token Pack' : '5-Hour Rolling Window'}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-zinc-500">{ku.displayKey}</p>
                  </div>

                  {isWindow && (
                    <div className="inline-flex items-center gap-2 text-xs bg-violet-50 text-[#6D28D9] px-3 py-1.5 rounded-full border border-violet-200 self-start sm:self-auto font-semibold tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Next Reset:</span>
                      <span className="font-mono font-bold text-zinc-950">{formatCountdownFrom(ku.nextResetTime)}</span>
                    </div>
                  )}
                </div>

                {/* Strict Key-Type-Specific Metrics */}
                {isWindow && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-[#FAF9F7] border border-zinc-200/80 p-4 rounded-xl space-y-1">
                      <span className="text-xs font-medium text-zinc-500">Consumed This Window</span>
                      <p className="font-display text-2xl font-extrabold text-amber-600 tabular-nums">
                        {formatTokens(wUsed)}
                      </p>
                      <div className="w-full bg-zinc-200 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-amber-500 h-full transition-all" style={{ width: `${wPct}%` }} />
                      </div>
                    </div>

                    <div className="bg-[#FAF9F7] border border-zinc-200/80 p-4 rounded-xl space-y-1">
                      <span className="text-xs font-medium text-zinc-500">Remaining This Window</span>
                      <p className="font-display text-2xl font-extrabold text-emerald-700 tabular-nums">
                        {formatTokens(wRemaining)}
                      </p>
                      <p className="text-xs text-zinc-500">Resets every 5 hours</p>
                    </div>

                    <div className="bg-[#FAF9F7] border border-zinc-200/80 p-4 rounded-xl space-y-1">
                      <span className="text-xs font-medium text-zinc-500">5-Hour Window Limit</span>
                      <p className="font-display text-2xl font-extrabold text-zinc-950 tabular-nums">
                        {formatTokens(wLimit)}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {ku.expiresAt ? `Plan valid until ${new Date(ku.expiresAt).toLocaleDateString()}` : 'Active rolling plan'}
                      </p>
                    </div>
                  </div>
                )}

                {isCredit && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-[#FAF9F7] border border-zinc-200/80 p-4 rounded-xl space-y-1">
                      <span className="text-xs font-medium text-zinc-500">Credits Pending</span>
                      <p className="font-display text-2xl font-extrabold text-emerald-700 tabular-nums">
                        ${cPending.toFixed(2)}
                      </p>
                      <p className="text-xs text-zinc-500">Available credit balance</p>
                    </div>

                    <div className="bg-[#FAF9F7] border border-zinc-200/80 p-4 rounded-xl space-y-1">
                      <span className="text-xs font-medium text-zinc-500">Credits Consumed</span>
                      <p className="font-display text-2xl font-extrabold text-amber-600 tabular-nums">
                        ${cUsed.toFixed(2)}
                      </p>
                      <div className="w-full bg-zinc-200 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-amber-500 h-full transition-all" style={{ width: `${cPct}%` }} />
                      </div>
                    </div>

                    <div className="bg-[#FAF9F7] border border-zinc-200/80 p-4 rounded-xl space-y-1">
                      <span className="text-xs font-medium text-zinc-500">Total Credits Granted</span>
                      <p className="font-display text-2xl font-extrabold text-zinc-950 tabular-nums">
                        ${cGranted.toFixed(2)}
                      </p>
                      <p className="text-xs text-zinc-500">Usage-based deduction</p>
                    </div>
                  </div>
                )}

                {isToken && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-[#FAF9F7] border border-zinc-200/80 p-4 rounded-xl space-y-1">
                      <span className="text-xs font-medium text-zinc-500">Tokens Consumed</span>
                      <p className="font-display text-2xl font-extrabold text-amber-600 tabular-nums">
                        {formatTokens(tUsed)}
                      </p>
                      <div className="w-full bg-zinc-200 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-amber-500 h-full transition-all" style={{ width: `${tPct}%` }} />
                      </div>
                    </div>

                    <div className="bg-[#FAF9F7] border border-zinc-200/80 p-4 rounded-xl space-y-1">
                      <span className="text-xs font-medium text-zinc-500">Tokens Remaining</span>
                      <p className="font-display text-2xl font-extrabold text-emerald-700 tabular-nums">
                        {formatTokens(tRemaining)}
                      </p>
                      <p className="text-xs text-zinc-500">Fixed consumable pack</p>
                    </div>

                    <div className="bg-[#FAF9F7] border border-zinc-200/80 p-4 rounded-xl space-y-1">
                      <span className="text-xs font-medium text-zinc-500">Pack Size</span>
                      <p className="font-display text-2xl font-extrabold text-zinc-950 tabular-nums">
                        {formatTokens(tLimit)}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {ku.expiresAt ? `Valid until ${new Date(ku.expiresAt).toLocaleDateString()}` : 'Non-rolling quota'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Compact Telemetry Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-zinc-200">
          <span className="text-zinc-500 font-medium">Active Keys</span>
          <span className="font-bold text-zinc-950 tabular-nums">{stats.activeKeysCount ?? 0}</span>
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-zinc-200">
          <span className="text-zinc-500 font-medium">Success Rate</span>
          <span className="font-bold text-zinc-950 tabular-nums">{successRate}</span>
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-zinc-200">
          <span className="text-zinc-500 font-medium">Avg Latency</span>
          <span className="font-bold text-emerald-700 tabular-nums">
            {stats.avgLatencyMs ? (stats.avgLatencyMs >= 1000 ? `${(stats.avgLatencyMs / 1000).toFixed(2)}s` : `${stats.avgLatencyMs}ms`) : avgLatency}
          </span>
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-zinc-200">
          <span className="text-zinc-500 font-medium">Cached Tokens</span>
          <span className="font-bold text-zinc-950 tabular-nums">{formatTokens(stats.totalCachedTokens || 0)}</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[#ede8e1] pb-3 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'requests'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-[#64607d] hover:text-[#1e1b2e] hover:bg-[#faf8f5]'
          }`}
        >
          <BarChart2 className="w-3.5 h-3.5" />
          <span>API Request History ({recentRequests.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('ledger')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'ledger'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-[#64607d] hover:text-[#1e1b2e] hover:bg-[#faf8f5]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Usage Ledger Audits ({isCreditPlan ? creditLedgers.length : tokenLedgers.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('transactions')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'transactions'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-[#64607d] hover:text-[#1e1b2e] hover:bg-[#faf8f5]'
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Transaction & Grant History</span>
        </button>
      </div>

      {/* Tab 1: API Request History */}
      {activeTab === 'requests' && (
        <div className="bg-white rounded-3xl border border-[#ede8e1] overflow-hidden shadow-playful">
          <div className="p-4.5 border-b border-[#ede8e1] flex items-center justify-between bg-[#faf8f5]">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1e1b2e]">
              <BarChart2 className="w-4 h-4 text-violet-600" />
              <span>Recent Gateway Request Stream</span>
            </div>
            <span className="text-xs text-[#64607d]">Showing up to 50 recent events</span>
          </div>

          {recentRequests.some((r: any) => r.statusCode >= 400) && (
            <div className="p-3 bg-amber-50/80 border-b border-amber-200/60 text-xs text-amber-900 flex items-center justify-between gap-3 px-4.5 font-sans">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  One or more recent requests encountered an issue. Click <strong>"How to Resolve"</strong> next to any failed request for an instant step-by-step fix.
                </span>
              </div>
            </div>
          )}

          {recentRequests.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#64607d] space-y-2">
              <p className="font-bold text-[#1e1b2e]">No API requests logged yet.</p>
              <p>Make a request using Cursor, Claude Code, or our interactive playground to view real-time telemetry.</p>
            </div>
          ) : (
            <div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-[#ede8e1] text-[#64607d] uppercase bg-[#faf8f5] text-[10px] font-bold">
                      <th className="py-3 px-3.5 whitespace-nowrap">Timestamp</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Target Model</th>
                      <th className="py-3 px-3.5 whitespace-nowrap">Endpoint</th>
                      <th className="py-3 px-3.5 whitespace-nowrap text-center">Status</th>
                      <th className="py-3 px-3.5 whitespace-nowrap text-right">Time Taken</th>
                      <th className="py-3 px-3.5 whitespace-nowrap text-right">Input</th>
                      <th className="py-3 px-3.5 whitespace-nowrap text-right">Output</th>
                      <th className="py-3 px-3.5 whitespace-nowrap text-right">Cache</th>
                      <th className="py-3 px-3.5 whitespace-nowrap text-right">Total Tokens</th>
                      {isCreditPlan && (
                        <>
                          <th className="py-3 px-3.5 whitespace-nowrap text-right">Input Credits</th>
                          <th className="py-3 px-3.5 whitespace-nowrap text-right">Output Credits</th>
                          <th className="py-3 px-3.5 whitespace-nowrap text-right">Total Credits</th>
                        </>
                      )}
                      <th className="py-3 px-3.5 whitespace-nowrap text-center">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ede8e1]">
                    {paginatedRequests.map((req: any, i: number) => {
                      const isEstimated = req.isEstimated || req.usageSource === 'LOCAL_CALCULATED';
                      const inTok = Number(req.promptTokens || req.inputTokens || 0);
                      const outTok = Number(req.completionTokens || req.outputTokens || 0);
                      const cachedTok = Number(req.cachedTokens || 0);
                      const totTok = Number(req.totalTokens || (inTok + outTok));
                      const latMs = Number(req.latencyMs || 0);
                      const latFormatted = req.formattedLatency || (latMs >= 1000 ? `${(latMs / 1000).toFixed(2)}s` : `${latMs}ms`);

                      return (
                        <tr key={i} className="hover:bg-[#faf8f5]/60 transition-colors">
                          <td className="py-3 px-3.5 whitespace-nowrap">
                            <div className="font-semibold text-[#1e1b2e]">
                              {new Date(req.createdAt).toLocaleDateString()}
                            </div>
                            <div className="text-[10px] text-[#64607d]">
                              {new Date(req.createdAt).toLocaleTimeString()}
                            </div>
                          </td>
                          <td className="py-3 px-3.5 font-semibold text-violet-700 whitespace-nowrap">
                            {req.model}
                          </td>
                          <td className="py-3 px-3.5 text-[#64607d] text-[11px] whitespace-nowrap">
                            {req.endpoint || '/v1/messages'}
                          </td>
                          <td className="py-3 px-3.5 text-center whitespace-nowrap">
                            {req.statusCode >= 200 && req.statusCode < 300 ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                {req.statusCode || 200}
                              </span>
                            ) : (
                              <div className="flex flex-col items-center gap-1">
                                <span className="px-2 py-0.5 rounded-full text-[9.5px] font-sans font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                  {req.friendlyError?.simpleTitle || `Failed (${req.statusCode})`}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedSolution({
                                      error:
                                        req.friendlyError ||
                                        getFriendlyError({
                                          statusCode: req.statusCode,
                                          errorCode: req.errorCode,
                                          errorMessage: req.errorMessage,
                                          model: req.model,
                                        }),
                                      rawEvent: req,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9.5px] font-sans font-bold bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 transition-colors shadow-2xs cursor-pointer"
                                >
                                  <Wrench className="w-3 h-3 text-rose-500" />
                                  <span>How to Resolve</span>
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3.5 text-right whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded text-[10.5px] font-mono font-bold border inline-flex items-center gap-1 ${
                              latMs < 5000
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : latMs < 10000
                                ? 'bg-teal-50 text-teal-800 border-teal-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}>
                              {latFormatted}
                              {req.streaming && (
                                <span className="text-[9px] px-1 py-0.1 rounded bg-white/70 border border-current font-sans font-semibold">
                                  SSE
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="py-3 px-3.5 text-right text-[#64607d] font-mono whitespace-nowrap">
                            {inTok.toLocaleString()}
                          </td>
                          <td className="py-3 px-3.5 text-right text-[#64607d] font-mono whitespace-nowrap">
                            {outTok.toLocaleString()}
                          </td>
                          <td className="py-3 px-3.5 text-right whitespace-nowrap">
                            {cachedTok > 0 ? (
                              <span className="px-1.5 py-0.5 rounded bg-cyan-50 text-cyan-800 border border-cyan-200 text-[10px] font-bold font-mono">
                                {cachedTok.toLocaleString()}
                              </span>
                            ) : (
                              <span className="text-[#a8a29e] font-mono text-[11px]">0</span>
                            )}
                          </td>
                          <td className="py-3 px-3.5 text-right font-bold text-[#1e1b2e] font-mono whitespace-nowrap">
                            <span>{totTok.toLocaleString()}</span>
                            {isEstimated && (
                              <span
                                className="ml-1.5 text-[9px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200 font-sans"
                                title="Estimated via length heuristics"
                              >
                                ESTIMATED
                              </span>
                            )}
                          </td>
                          {isCreditPlan && (
                            <>
                              <td className="py-3 px-3.5 text-right text-[#64607d] font-mono whitespace-nowrap">
                                ${Number(req.inputCreditsUsedUsd || 0).toFixed(4)}
                              </td>
                              <td className="py-3 px-3.5 text-right text-[#64607d] font-mono whitespace-nowrap">
                                ${Number(req.outputCreditsUsedUsd || 0).toFixed(4)}
                              </td>
                              <td className="py-3 px-3.5 text-right font-bold text-emerald-700 font-mono whitespace-nowrap">
                                ${Number(req.costDeductedUsd || req.costUsd || req.customerCostUsd || 0).toFixed(4)}
                              </td>
                            </>
                          )}
                          <td className="py-3 px-3.5 text-center whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-sans font-bold ${
                              isEstimated
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}>
                              {isEstimated ? 'Estimated' : 'Live Metered'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="p-3.5 border-t border-[#ede8e1] flex items-center justify-between text-xs font-sans bg-[#faf8f5]">
                  <span className="text-[#64607d]">
                    Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="p-1.5 rounded-lg border border-[#ede8e1] bg-white text-[#1e1b2e] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="p-1.5 rounded-lg border border-[#ede8e1] bg-white text-[#1e1b2e] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Usage Ledger Audits */}
      {activeTab === 'ledger' && (
        <div className="bg-white rounded-3xl border border-[#ede8e1] overflow-hidden shadow-playful">
          <div className="p-4.5 border-b border-[#ede8e1] flex items-center justify-between bg-[#faf8f5]">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1e1b2e]">
              <FileText className="w-4 h-4 text-violet-600" />
              <span>
                {isCreditPlan ? 'Credit Deduction & Grant Ledger' : 'Token Ledger Movements'}
              </span>
            </div>
            <span className="text-xs text-[#64607d]">Cryptographically verified entries</span>
          </div>

          {isCreditPlan ? (
            creditLedgers.length === 0 ? (
              <div className="py-16 text-center text-xs text-[#64607d] space-y-2">
                <p className="font-bold text-[#1e1b2e]">No credit ledger records found.</p>
                <p>Every credit deduction or grant is registered with atomic transaction guarantees.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-[#ede8e1] text-[#64607d] uppercase bg-[#faf8f5] text-[10px] font-bold">
                      <th className="py-3 px-4">Date & Time</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4 text-right">Amount Charged</th>
                      <th className="py-3 px-4 text-right">Balance After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ede8e1]">
                    {creditLedgers.map((entry: any, i: number) => (
                      <tr key={i} className="hover:bg-[#faf8f5]/60 transition-colors">
                        <td className="py-3 px-4 text-[#1e1b2e]">
                          {new Date(entry.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            entry.entryType === 'GRANT'
                              ? 'bg-emerald-100 text-emerald-800'
                              : entry.entryType === 'REFUND'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {entry.entryType || 'USAGE'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-violet-700">
                          {entry.description || 'API Model Completion'}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-amber-600">
                          {entry.entryType === 'GRANT' ? '+' : '-'}${Number(entry.customerCostUsd || 0).toFixed(5)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-700">
                          ${Number(entry.balanceAfterUsd || 0).toFixed(5)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            tokenLedgers.length === 0 ? (
              <div className="py-16 text-center text-xs text-[#64607d] space-y-2">
                <p className="font-bold text-[#1e1b2e]">No token ledger records found.</p>
                <p>Every token deduction is registered and verified in real time.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-[#ede8e1] text-[#64607d] uppercase bg-[#faf8f5] text-[10px] font-bold">
                      <th className="py-3 px-4">Date & Time</th>
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4 text-right">Tokens Charged</th>
                      <th className="py-3 px-4 text-right">Balance After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ede8e1]">
                    {tokenLedgers.map((entry: any, i: number) => (
                      <tr key={i} className="hover:bg-[#faf8f5]/60 transition-colors">
                        <td className="py-3 px-4 text-[#1e1b2e]">
                          {new Date(entry.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 font-semibold text-violet-700">
                          {entry.reason || 'Completion Deduction'}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-amber-600">
                          -{formatTokens(entry.amount)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-700">
                          {formatTokens(entry.balanceAfter)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      )}

      {/* Tab 3: Unified Transactions & Grant History */}
      {activeTab === 'transactions' && (
        <div className="bg-white rounded-3xl border border-[#ede8e1] overflow-hidden shadow-playful">
          <div className="p-4.5 border-b border-[#ede8e1] flex items-center justify-between bg-[#faf8f5]">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1e1b2e]">
              <Receipt className="w-4 h-4 text-violet-600" />
              <span>Unified Account Transactions & Purchase Grants</span>
            </div>
            <span className="text-xs text-[#64607d]">IDOR protected customer audit view</span>
          </div>

          {loadingTx ? (
            <div className="py-16 text-center text-xs text-[#64607d] space-y-2">
              <div className="w-5 h-5 border-2 border-violet-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p>Loading transactions...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="py-16 text-center text-xs text-[#64607d] space-y-2">
              <p className="font-bold text-[#1e1b2e]">No transactions recorded yet.</p>
              <p>Purchases, refunds, and balance adjustments will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-[#ede8e1] text-[#64607d] uppercase bg-[#faf8f5] text-[10px] font-bold">
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4 text-right">Amount / Tokens</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ede8e1]">
                  {transactions.map((tx: any, i: number) => {
                    const isCredit = tx.category === 'credit_ledger';
                    const isToken = tx.category === 'token_ledger';
                    const isPurchase = tx.category === 'purchase';
                    return (
                      <tr key={i} className="hover:bg-[#faf8f5]/60 transition-colors">
                        <td className="py-3 px-4 text-[#1e1b2e] whitespace-nowrap">
                          {new Date(tx.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold font-sans uppercase bg-[#faf8f5] border border-[#ede8e1] text-[#4b4763]">
                            {isCredit ? 'Credit Movement' : isToken ? 'Token Quota' : 'Plan Purchase'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-violet-700">
                          {tx.description || tx.type || 'Transaction'}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#1e1b2e]">
                          {isCredit
                            ? `$${Number(tx.amount || 0).toFixed(2)} USD Credits`
                            : isToken
                            ? `${formatTokens(tx.amount)} Tokens`
                            : `₹${Number(tx.amount || 0).toLocaleString()} INR`}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase font-sans ${
                            tx.status === 'COMPLETED' || tx.status === 'SETTLED'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : tx.status === 'REFUNDED'
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : tx.status === 'FAILED'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            {tx.status || 'SETTLED'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <ErrorSolutionModal
        isOpen={Boolean(selectedSolution)}
        onClose={() => setSelectedSolution(null)}
        error={selectedSolution?.error || null}
        rawEvent={selectedSolution?.rawEvent || null}
      />
    </div>
  );
};

export default UserUsage;