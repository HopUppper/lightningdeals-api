import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Key,
  ArrowRight,
  Clock,
  CreditCard,
  Coins,
  BookOpen,
  Receipt,
  Copy,
  Check,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { userFetch } from '../../utils/api';

function formatTokens(val: any): string {
  const num = Number(val || 0);
  if (!Number.isFinite(num) || num <= 0) return '0';
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2)}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toLocaleString();
}

export const UserOverview: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [entitlements, setEntitlements] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState<string>('00:00:00');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const fetchUsage = async () => {
      try {
        const res = await userFetch('/api/user/usage');
        if (res.ok) setStats(await res.json());
      } catch {}
    };

    const fetchSubs = async () => {
      try {
        const res = await userFetch('/api/user/subscriptions');
        if (res.ok) setEntitlements(await res.json());
      } catch {}
    };

    const fetchOrders = async () => {
      try {
        const res = await userFetch('/api/user/orders');
        if (res.ok) {
          const data = await res.json();
          setOrders(data.orders || (Array.isArray(data) ? data : []));
        }
      } catch {}
    };

    Promise.allSettled([fetchSubs(), fetchUsage(), fetchOrders()]).finally(() => {
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const rawReset =
        entitlements?.activeSubscription?.nextResetTime ||
        entitlements?.activeSubscription?.nextResetIso ||
        entitlements?.summary?.rollingPools?.[0]?.nextResetTime;

      if (!rawReset) return;
      const diff = new Date(rawReset).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft('00:00:00');
        return;
      }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
    }, 1000);
    return () => clearInterval(interval);
  }, [entitlements]);

  const firstName = user?.name ? user.name.split(' ')[0] : 'there';
  const activeSub = entitlements?.activeSubscription;
  const keysList: any[] = entitlements?.keys || stats?.keys || [];
  const activeKeys = keysList.filter((k) => k.status === 'active');

  const creditBalance = Number(
    entitlements?.summary?.totalCreditBalanceUsd ?? activeSub?.creditBalanceUsd ?? 0
  );
  const tokensRemaining = Number(
    entitlements?.summary?.totalTokensRemaining ?? activeSub?.tokensRemaining ?? stats?.tokensRemaining ?? 0
  );
  const billingType = activeSub?.billingType || (creditBalance > 0 ? 'credit' : tokensRemaining > 0 ? 'token' : null);

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {}
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Clean Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#18181B]">
            Welcome, {firstName}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Your API balance, active keys, and quick setup details at a glance.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link to="/pricing" className="ui-button-brand text-xs px-4">
            Buy Plan
          </Link>
          <Link to="/dashboard/keys" className="ui-button-secondary text-xs px-4 gap-1.5">
            <Key className="w-3.5 h-3.5 text-zinc-500" />
            <span>API Keys</span>
          </Link>
        </div>
      </div>

      {/* Top 3 At-a-Glance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Remaining Balance / Quota */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">
              {billingType === 'credit'
                ? 'Remaining Credits'
                : billingType === 'window'
                ? '5-Hour Window'
                : 'Remaining Tokens'}
            </span>
            {billingType === 'credit' ? (
              <CreditCard className="w-4 h-4 text-emerald-600" />
            ) : billingType === 'window' ? (
              <Clock className="w-4 h-4 text-[#6D28D9]" />
            ) : (
              <Coins className="w-4 h-4 text-[#6D28D9]" />
            )}
          </div>

          {loading ? (
            <div className="h-8 w-28 rounded-lg bg-zinc-100 animate-pulse" />
          ) : billingType === 'credit' ? (
            <>
              <div className="font-display text-3xl font-extrabold text-emerald-700 tabular-nums">
                ${creditBalance.toFixed(2)}
              </div>
              <p className="text-xs text-zinc-500">Available API credit balance</p>
            </>
          ) : billingType === 'window' ? (
            <>
              <div className="font-display text-3xl font-extrabold text-zinc-950 tabular-nums">
                {formatTokens(tokensRemaining)}
              </div>
              <p className="text-xs text-zinc-500 tabular-nums">
                Refreshes in {timeLeft}
              </p>
            </>
          ) : tokensRemaining > 0 ? (
            <>
              <div className="font-display text-3xl font-extrabold text-zinc-950 tabular-nums">
                {formatTokens(tokensRemaining)}
              </div>
              <p className="text-xs text-zinc-500">Consumable tokens left</p>
            </>
          ) : (
            <>
              <div className="font-display text-2xl font-bold text-zinc-950">No active plan</div>
              <Link to="/pricing" className="text-xs font-semibold text-[#6D28D9] hover:underline inline-flex items-center gap-1">
                <span>Choose a plan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </>
          )}
        </div>

        {/* Card 2: Active API Keys */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Active API Keys</span>
            <Key className="w-4 h-4 text-[#6D28D9]" />
          </div>
          <div className="font-display text-3xl font-extrabold text-zinc-950 tabular-nums">
            {loading ? '—' : activeKeys.length}
          </div>
          <Link to="/dashboard/keys" className="text-xs font-semibold text-[#6D28D9] hover:underline inline-flex items-center gap-1">
            <span>Manage keys</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Card 3: Active Plan & Validity */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Current Plan</span>
            <span
              className={`w-2 h-2 rounded-full ${activeSub ? 'bg-emerald-500' : 'bg-zinc-300'}`}
            />
          </div>
          <div className="font-display text-xl font-bold text-zinc-950 truncate">
            {loading ? '—' : activeSub?.planName || activeSub?.plan || 'Free Account'}
          </div>
          <p className="text-xs text-zinc-500">
            {activeSub?.expiresAt
              ? `Valid until ${new Date(activeSub.expiresAt).toLocaleDateString()}`
              : 'Purchase a plan to unlock models'}
          </p>
        </div>
      </div>

      {/* Active Keys Table (only shown if customer has keys) */}
      {keysList.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.04)] overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-zinc-950">Your API Keys</h2>
            <Link to="/dashboard/keys" className="text-xs font-semibold text-[#6D28D9] hover:underline">
              All keys →
            </Link>
          </div>
          <div className="divide-y divide-zinc-100">
            {keysList.slice(0, 4).map((k: any) => (
              <div key={k.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-zinc-950">{k.plan || k.name || 'API Key'}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 capitalize">
                      {k.status}
                    </span>
                  </div>
                  <p className="font-mono text-zinc-500">{k.displayKey || `${k.keyPrefix}••••`}</p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-semibold text-zinc-800 tabular-nums">
                    {k.billingType === 'credit'
                      ? `$${Number(k.creditBalanceUsd || 0).toFixed(2)} left`
                      : `${formatTokens(k.tokensRemaining)} tokens`}
                  </span>
                  <Link
                    to="/dashboard/keys"
                    className="text-xs font-semibold text-[#6D28D9] hover:underline"
                  >
                    Open
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Connect Endpoints Card */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-950">Quick Connect Endpoints</h2>
            <p className="text-xs text-zinc-500">Use these base URLs in your SDK, Cursor, Codex, or Claude Code CLI.</p>
          </div>
          <Link to="/docs" className="text-xs font-semibold text-[#6D28D9] hover:underline inline-flex items-center gap-1 shrink-0">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Read Docs</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-zinc-200 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-zinc-500 block">OpenAI SDK / Cursor / Codex</span>
              <code className="font-mono text-zinc-900 font-semibold truncate block">https://lightningapi.pro/v1</code>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('https://lightningapi.pro/v1', 'openai-url')}
              className="p-1.5 rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-950 shrink-0 cursor-pointer"
              title="Copy URL"
            >
              {copiedId === 'openai-url' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-zinc-200 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-zinc-500 block">Anthropic SDK / Claude Code / Cline</span>
              <code className="font-mono text-zinc-900 font-semibold truncate block">https://lightningapi.pro</code>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('https://lightningapi.pro', 'anthropic-url')}
              className="p-1.5 rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-950 shrink-0 cursor-pointer"
              title="Copy URL"
            >
              {copiedId === 'anthropic-url' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Recent Orders (only if customer has placed orders) */}
      {orders.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.04)] overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-zinc-950 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#6D28D9]" />
              <span>Recent Orders</span>
            </h2>
            <Link to="/dashboard/orders" className="text-xs font-semibold text-[#6D28D9] hover:underline">
              View all →
            </Link>
          </div>
          <div className="divide-y divide-zinc-100">
            {orders.slice(0, 3).map((o: any) => (
              <div key={o.id} className="px-5 py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-zinc-900">{o.planName || o.plan?.displayName || 'API Plan'}</p>
                  <p className="font-mono text-[11px] text-zinc-500">{o.internalOrderId || o.id}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-zinc-950 tabular-nums">₹{Number(o.amountInr || 0).toLocaleString()}</p>
                  <p className="text-[11px] text-zinc-500 capitalize">{o.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default UserOverview;
