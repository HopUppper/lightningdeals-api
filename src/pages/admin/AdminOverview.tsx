import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, Key, Activity, Zap, Server, ShieldCheck, DollarSign, Clock, HelpCircle, AlertTriangle, RefreshCw, CheckCircle2, Layers, ShoppingBag, Gift, ArrowUpRight } from 'lucide-react';
import { adminFetch } from '../../utils/api';
import { MetricsGridSkeleton, TableRowsSkeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../context/AuthContext';

export const AdminOverview: React.FC = () => {
  const { adminLogout } = useAuth();
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const [actionCenter, setActionCenter] = useState<any[]>([]);
  const [subMetrics, setSubMetrics] = useState<any>(null);
  const [opsSnapshot, setOpsSnapshot] = useState<any>(null);
  const [runningOps, setRunningOps] = useState(false);
  const [savingOpsCfg, setSavingOpsCfg] = useState(false);
  const [opsCfgForm, setOpsCfgForm] = useState({ adminAlertWhatsapp: '', adminAlertWebhookUrl: '', lowBalanceThresholdUsd: '5' });
  const [digestCopied, setDigestCopied] = useState(false);

  const loadOverview = async (isInitial = false) => {
    if (isInitial) setLoading(true);
    setUpdateError(null);
    try {
      const [res, acRes, smRes, opsRes] = await Promise.all([
        adminFetch('/api/admin/overview'),
        adminFetch('/api/admin/action-center').catch(() => null),
        adminFetch('/api/admin/subscriptions/metrics').catch(() => null),
        adminFetch('/api/admin/automation/status').catch(() => null),
      ]);

      if (res.ok) {
        setOverview(await res.json());
        setLastUpdated(new Date().toLocaleTimeString());
      } else {
        const errJson = await res.json().catch(() => ({}));
        setUpdateError(errJson.error?.message || 'Unable to load live data. Database connection unavailable.');
      }

      if (acRes && acRes.ok) {
        const acData = await acRes.json();
        setActionCenter(acData.items || []);
      }

      if (smRes && smRes.ok) {
        setSubMetrics(await smRes.json());
      }

      if (opsRes && opsRes.ok) {
        const opsData = await opsRes.json();
        setOpsSnapshot(opsData);
        if (opsData?.config) {
          setOpsCfgForm({
            adminAlertWhatsapp: opsData.config.adminAlertWhatsapp || '',
            adminAlertWebhookUrl: opsData.config.adminAlertWebhookUrl || '',
            lowBalanceThresholdUsd: String(opsData.config.lowBalanceThresholdUsd ?? 5),
          });
        }
      }
    } catch (e: any) {
      setUpdateError(e.message || 'Unable to load live data. Database connection unavailable.');
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview(true);
    const interval = setInterval(() => loadOverview(false), 15000);
    return () => clearInterval(interval);
  }, []);

  const formatTokens = (val: string | number) => {
    const num = Number(val || 0);
    if (num >= 1000000000) return `${(num / 1000000000).toFixed(2)}B`;
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toLocaleString();
  };

  if (loading && !overview) {
    return (
      <div className="space-y-6">
        <MetricsGridSkeleton count={4} />
        <MetricsGridSkeleton count={4} />
        <TableRowsSkeleton rows={5} />
      </div>
    );
  }

  if (updateError && !overview) {
    const isAuthError = updateError.toLowerCase().includes('session') || updateError.toLowerCase().includes('authentication') || updateError.toLowerCase().includes('expired');
    return (
      <div className="technical-panel p-8 text-center space-y-4 max-w-lg mx-auto my-12 font-sans">
        <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
        <h2 className="text-base font-bold text-fg">{isAuthError ? 'Admin Session Expired' : 'Database Connection Unavailable'}</h2>
        <p className="text-xs text-rose-600 font-mono leading-relaxed">{updateError}</p>
        <button
          onClick={() => {
            if (isAuthError) {
              adminLogout();
            } else {
              loadOverview(true);
            }
          }}
          className="ui-button-primary text-xs py-2 px-4 gap-2 font-mono font-bold mx-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{isAuthError ? 'Re-authenticate Admin Session' : 'Retry Database Connection'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-zinc-200">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight font-display">
              Operations Overview
            </h1>
            {lastUpdated && (
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
                  updateError
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${updateError ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                {updateError ? 'Update failed' : `Live · ${lastUpdated}`}
              </span>
            )}
          </div>
          <p className="text-sm text-zinc-500">
            Prepaid orders, active developer keys, token balances, and upstream provider capacity.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          <Link to="/deez/fulfillment" className="ui-button-primary text-xs px-3.5 gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Fulfillment Queue</span>
          </Link>
          <Link to="/deez/orders" className="ui-button-secondary text-xs px-3.5 gap-1.5">
            <Layers className="w-3.5 h-3.5 text-zinc-500" />
            <span>Orders</span>
          </Link>
          <Link to="/deez/keys" className="ui-button-secondary text-xs px-3.5 gap-1.5">
            <span>+ Create Key</span>
          </Link>
        </div>
      </div>

      {/* Action Center Banner */}
      {actionCenter.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>Needs Attention ({actionCenter.length})</span>
          </h2>

          <div className="grid grid-cols-1 gap-2">
            {actionCenter.map((item) => (
              <Link
                key={item.id}
                to={item.actionUrl}
                className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 transition-colors ${
                  item.type === 'critical' ? 'bg-rose-50/80 border-rose-200 text-rose-800 hover:bg-rose-50' :
                  item.type === 'warning' ? 'bg-amber-50/80 border-amber-200 text-amber-900 hover:bg-amber-50' :
                  'bg-violet-50/70 border-violet-200 text-violet-900 hover:bg-violet-50'
                }`}
              >
                <div className="space-y-0.5">
                  <p className="font-semibold text-zinc-950 text-sm">{item.title}</p>
                  <p className="text-xs text-zinc-600">{item.subtitle}</p>
                </div>
                <span className="px-3 py-1.5 bg-white border border-zinc-200 rounded-lg text-xs font-medium text-zinc-800 shrink-0 shadow-2xs flex items-center gap-1">
                  <span>Resolve</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] hover:border-zinc-300 transition-colors flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Prepaid Revenue</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-display text-zinc-950 tabular-nums tracking-tight">
            ₹{(overview?.revenueInr || 0).toLocaleString()}
          </p>
          <p className="text-xs text-zinc-500 tabular-nums">
            {overview?.totalOrders || 0} paid · {overview?.pendingOrders || 0} pending
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] hover:border-zinc-300 transition-colors flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Active Customers</span>
            <div className="w-7 h-7 rounded-lg bg-violet-50 text-[#6D28D9] border border-violet-200/70 flex items-center justify-center">
              <Users className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-display text-zinc-950 tabular-nums tracking-tight">
            {overview?.totalUsers || 0}
          </p>
          <p className="text-xs text-[#6D28D9] font-medium tabular-nums">
            {overview?.activeUsers || 0} accounts · {overview?.activeKeys || 0} active keys
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] hover:border-zinc-300 transition-colors flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Tokens Used Today</span>
            <div className="w-7 h-7 rounded-lg bg-violet-50 text-[#6D28D9] border border-violet-200/70 flex items-center justify-center">
              <Zap className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-display text-zinc-950 tabular-nums tracking-tight">
            {formatTokens(overview?.tokensUsedToday)}
          </p>
          <p className="text-xs text-zinc-500 tabular-nums">5h window: {formatTokens(overview?.tokensUsedThisWindow)}</p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] hover:border-zinc-300 transition-colors flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Gateway Requests</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center">
              <Activity className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-display text-zinc-950 tabular-nums tracking-tight">
            {(overview?.requestsToday || 0).toLocaleString()}
          </p>
          <p className="text-xs text-zinc-500 tabular-nums">All-time: {(overview?.totalRequests || 0).toLocaleString()}</p>
        </div>
      </div>

      {/* Fulfillment & Subscriptions Telemetry Section */}
      {subMetrics && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">
              Fulfillment &amp; Subscriptions
            </h2>
            <Link to="/deez/fulfillment" className="text-xs text-[#6D28D9] font-medium hover:underline">
              Open Fulfillment Queue →
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-[0_1px_2px_rgba(24,24,27,0.04)] space-y-2.5">
              <span className="text-xs font-medium text-zinc-500 block">Fulfillment Status</span>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Completed today</span>
                  <span className="font-semibold text-emerald-600 tabular-nums">{subMetrics.fulfillment?.completedToday || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Pending</span>
                  <span className="font-semibold text-amber-600 tabular-nums">{subMetrics.fulfillment?.pending || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Failed</span>
                  <span className="font-semibold text-rose-600 tabular-nums">{subMetrics.fulfillment?.failed || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Manual review</span>
                  <span className="font-semibold text-[#6D28D9] tabular-nums">{subMetrics.fulfillment?.manualReview || 0}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex flex-col justify-between space-y-2">
              <span className="text-xs font-medium text-zinc-500">Active Subscriptions</span>
              <p className="text-2xl font-bold font-display text-emerald-600 tabular-nums">
                {subMetrics.subscriptions?.active || 0}
              </p>
              <p className="text-xs text-zinc-500">Currently active entitlements</p>
            </div>

            <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex flex-col justify-between space-y-2">
              <span className="text-xs font-medium text-zinc-500">Expiring in 7 Days</span>
              <p className="text-2xl font-bold font-display text-amber-600 tabular-nums">
                {subMetrics.subscriptions?.expiringIn7Days || 0}
              </p>
              <p className="text-xs text-zinc-500">Renewal reminder triggers</p>
            </div>

            <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-[0_1px_2px_rgba(24,24,27,0.04)] space-y-2.5">
              <span className="text-xs font-medium text-zinc-500 block">Expired &amp; Low Stock</span>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Expired</span>
                  <span className="font-semibold text-rose-600 tabular-nums">{subMetrics.subscriptions?.expired || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Low stock alerts</span>
                  <span className="font-semibold text-amber-600 tabular-nums">{subMetrics.lowStock?.length || 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upstream Vendor Capacity & 5-Hour Rolling Key Telemetry */}
      {overview?.masterVendorCapacity && (
        <div className="bg-white rounded-2xl border border-zinc-200 shadow-[0_1px_2px_rgba(24,24,27,0.04)] overflow-hidden">
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-200/70 text-[#6D28D9] flex items-center justify-center shrink-0">
                <RefreshCw className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-semibold text-zinc-950">
                    Upstream Capacity — {overview.masterVendorCapacity.providerName}
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {overview.masterVendorCapacity.windowHours || 5}h rolling refresh
                  </span>
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Automatically replenishes every {overview.masterVendorCapacity.windowHours || 5} hours on a sliding window.
                </p>
              </div>
            </div>

            <Link
              to="/deez/providers"
              className="text-xs font-medium text-[#6D28D9] hover:underline flex items-center gap-1 self-start sm:self-auto shrink-0"
            >
              <span>Manage Providers</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-100">
            <div className="p-5 space-y-1">
              <span className="text-xs font-medium text-zinc-500">Rolling Window Allowance</span>
              <p className="text-xl font-bold font-display text-zinc-950 tabular-nums">
                {formatTokens(overview.masterVendorCapacity.windowAllowance || 5000000)} / {overview.masterVendorCapacity.windowHours || 5}h
              </p>
              <p className="text-xs text-zinc-500">Supplied by master key</p>
            </div>

            <div className="p-5 space-y-1">
              <span className="text-xs font-medium text-zinc-500">Available in Current Window</span>
              <p className="text-xl font-bold font-display text-emerald-600 tabular-nums">
                {formatTokens(overview.masterVendorCapacity.availableTokens || 0)}
              </p>
              <p className="text-xs text-zinc-500">Active headroom for completions</p>
            </div>

            <div className="p-5 space-y-1">
              <span className="text-xs font-medium text-zinc-500">Consumed in Window</span>
              <p className="text-xl font-bold font-display text-amber-600 tabular-nums">
                {formatTokens(overview.masterVendorCapacity.windowTokensUsed || overview.tokensUsedThisWindow || 0)}
              </p>
              <p className="text-xs text-zinc-500">Replenishes 5 hours after generation</p>
            </div>
          </div>
        </div>
      )}

      {/* Health & Vendor Status Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Vendor Connectivity</p>
            <p className="text-base font-bold font-display text-zinc-950 mt-1 capitalize">
              {(overview?.vendorStatus || 'Healthy').toLowerCase()}
            </p>
          </div>
          <Server className="w-5 h-5 text-[#6D28D9] opacity-80" />
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Open Tickets</p>
            <p className="text-base font-bold font-display text-amber-600 mt-1 tabular-nums">{overview?.openSupportTickets || 0}</p>
          </div>
          <HelpCircle className="w-5 h-5 text-amber-600 opacity-80" />
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Gateway Error Rate</p>
            <p className="text-base font-bold font-display text-emerald-600 mt-1 tabular-nums">{overview?.errorRate || '0.0%'}</p>
          </div>
          <ShieldCheck className="w-5 h-5 text-emerald-600 opacity-80" />
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Average Latency</p>
            <p className="text-base font-bold font-display text-zinc-950 mt-1 tabular-nums">{overview?.avgLatencyMs || 7.8} ms</p>
          </div>
          <Clock className="w-5 h-5 text-[#6D28D9] opacity-80" />
        </div>
      </div>

      {/* Operations Automation, Canary & 24h Digest */}
      {opsSnapshot && (
        <div className="bg-white rounded-2xl border border-zinc-200 shadow-[0_1px_2px_rgba(24,24,27,0.04)] overflow-hidden">
          <div className="p-5 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#6D28D9]" />
                <h3 className="text-sm font-bold text-zinc-950">Autonomous Operations & Gateway Canary</h3>
                {opsSnapshot.latestCanary && (
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${opsSnapshot.latestCanary.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                    {opsSnapshot.latestCanary.ok ? `Canary PASS (${opsSnapshot.latestCanary.latencyMs}ms)` : 'Canary FAIL'}
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">
                Auto-watches master key balances (3m), gateway canary (15m), subscription lifecycle (10m), and daily digest.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {opsSnapshot.digest?.formattedSummary && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(opsSnapshot.digest.formattedSummary);
                    setDigestCopied(true);
                    setTimeout(() => setDigestCopied(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  {digestCopied ? 'Digest Copied' : 'Copy 24h Digest'}
                </button>
              )}
              <button
                type="button"
                disabled={runningOps}
                onClick={async () => {
                  setRunningOps(true);
                  try {
                    const r = await adminFetch('/api/admin/automation/run-now', { method: 'POST' });
                    if (r.ok) {
                      const d = await r.json();
                      if (d.snapshot) setOpsSnapshot(d.snapshot);
                    }
                  } finally {
                    setRunningOps(false);
                  }
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${runningOps ? 'animate-spin' : ''}`} />
                <span>{runningOps ? 'Running...' : 'Run Checks Now'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-zinc-100">
            <div className="p-5 space-y-3">
              <div className="text-xs font-semibold text-zinc-700">Recent Automated Alerts ({opsSnapshot.recentAlerts?.length || 0})</div>
              {(!opsSnapshot.recentAlerts || opsSnapshot.recentAlerts.length === 0) ? (
                <div className="text-xs text-zinc-500">All master key slots, canary checks, and lifecycles are healthy.</div>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {opsSnapshot.recentAlerts.slice(0, 6).map((a: any) => (
                    <div key={a.id} className="p-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs flex items-start justify-between gap-2">
                      <div>
                        <span className={`font-bold uppercase text-[10px] mr-1.5 ${a.severity === 'critical' ? 'text-rose-600' : a.severity === 'warning' ? 'text-amber-600' : 'text-violet-600'}`}>
                          {a.severity}
                        </span>
                        <span className="font-semibold text-zinc-900">{a.source}:</span>{' '}
                        <span className="text-zinc-600">{a.message}</span>
                      </div>
                      <span className="text-[10px] font-mono text-zinc-400 shrink-0">{new Date(a.timestamp).toLocaleTimeString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-5 space-y-3">
              <div className="text-xs font-semibold text-zinc-700">Alert Destinations & Thresholds</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={opsCfgForm.adminAlertWhatsapp}
                  onChange={(e) => setOpsCfgForm((p) => ({ ...p, adminAlertWhatsapp: e.target.value }))}
                  placeholder="Admin WhatsApp (+91...)"
                  className="px-3 py-2 rounded-xl border border-zinc-200 text-xs"
                />
                <input
                  type="text"
                  value={opsCfgForm.adminAlertWebhookUrl}
                  onChange={(e) => setOpsCfgForm((p) => ({ ...p, adminAlertWebhookUrl: e.target.value }))}
                  placeholder="Webhook URL (Slack/Discord)"
                  className="px-3 py-2 rounded-xl border border-zinc-200 text-xs"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={opsCfgForm.lowBalanceThresholdUsd}
                    onChange={(e) => setOpsCfgForm((p) => ({ ...p, lowBalanceThresholdUsd: e.target.value }))}
                    placeholder="Alert $ USD"
                    className="w-24 px-3 py-2 rounded-xl border border-zinc-200 text-xs"
                  />
                  <button
                    type="button"
                    disabled={savingOpsCfg}
                    onClick={async () => {
                      setSavingOpsCfg(true);
                      try {
                        await adminFetch('/api/admin/automation/config', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            adminAlertWhatsapp: opsCfgForm.adminAlertWhatsapp,
                            adminAlertWebhookUrl: opsCfgForm.adminAlertWebhookUrl,
                            lowBalanceThresholdUsd: Number(opsCfgForm.lowBalanceThresholdUsd) || 5,
                          }),
                        });
                      } finally {
                        setSavingOpsCfg(false);
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {savingOpsCfg ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOverview;
