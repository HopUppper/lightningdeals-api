import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Key,
  Layers,
  ShieldCheck,
  Terminal,
  AlertCircle,
} from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { SupportWidget } from '../components/SupportWidget';
import { CheckoutModal } from '../components/CheckoutModal';
import { usePlans, PlanItem } from '../context/PlansContext';
import { useAuth } from '../context/AuthContext';

export const PlanDetailPage: React.FC = () => {
  const { planId } = useParams<{ planId: string }>();
  const { plans, loading } = usePlans();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [checkoutPlan, setCheckoutPlan] = useState<PlanItem | null>(null);

  const plan = useMemo(() => {
    if (!planId) return undefined;
    return plans.find((p) => p.id === planId || p.slug === planId);
  }, [plans, planId]);

  if (loading && !plan) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] text-[#18181B] flex flex-col">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center py-20 text-sm font-mono text-[#52525B]">
          Loading plan details...
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] text-[#18181B] flex flex-col">
        <SiteHeader />
        <main className="flex-1 max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
          <h1 className="font-display text-3xl font-extrabold">Plan Not Found</h1>
          <p className="text-sm text-[#52525B]">
            The requested plan could not be found or is no longer active.
          </p>
          <Link to="/pricing" className="ax-pill-accent px-6 py-2.5 text-sm">
            Browse All Plans
          </Link>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const isRolling = plan.planCategory === 'claude_max_rolling';
  const hasYearly = isRolling && Boolean(plan.annualPriceInr && plan.annualPriceInr > 0);
  const isYearly = hasYearly && billingPeriod === 'yearly';
  const activePrice = isYearly ? (plan.annualPriceInr || plan.priceInr) : plan.priceInr;
  const activeOriginal = isRolling ? (isYearly ? plan.annualOriginalPriceInr : plan.originalPriceInr) : undefined;
  const activeValidity = isYearly ? (plan.annualValidityDays || 365) : plan.validityDays;

  const categoryInfo = (() => {
    switch (plan.planCategory) {
      case 'claude_max_rolling':
        return {
          title: 'Claude Max — 5-Hour Rolling Window',
          family: 'Anthropic Claude',
          limitations: 'Subject to the 5-hour rolling token ceiling and applicable RPM rate limits. Unused rolling capacity does not carry forward beyond the ceiling; access expires at the end of the stated validity period.',
        };
      case 'claude_openai_credits':
        return {
          title: 'Claude + OpenAI — API Credit Plan',
          family: 'Anthropic Claude & OpenAI',
          limitations: 'Credits are deducted per API request based on model input/output token rates. Requests pause once the credit balance is depleted.',
        };
      case 'openai_tokens':
        return {
          title: 'OpenAI — Token Plan',
          family: 'OpenAI GPT & Reasoning Series',
          limitations: 'Fixed consumable token quota for supported OpenAI models. Requests pause once the allocated token quota is consumed.',
        };
      case 'claude_tokens':
        return {
          title: 'Claude — Token Plan',
          family: 'Anthropic Claude',
          limitations: 'Fixed consumable token quota for supported Claude models. Requests pause once the allocated token quota is consumed.',
        };
      case 'local_models_tokens':
        return {
          title: 'Local Models — Token Plan',
          family: 'DeepSeek, Gemini, Grok, Qwen & GLM',
          limitations: 'Fixed consumable token quota for supported open-weights and multi-lab models. Requests pause once the allocated token quota is consumed.',
        };
      default:
        return {
          title: 'Digital API Plan',
          family: 'Multi-Model Gateway',
          limitations: 'Subject to plan quota, RPM limits, and Terms of Service.',
        };
    }
  })();

  const handlePurchase = () => {
    const payload: PlanItem = {
      ...plan,
      priceInr: activePrice,
      validityDays: activeValidity,
    };
    if (user) {
      setCheckoutPlan(payload);
    } else {
      navigate(`/register?plan=${plan.id}&billing=${isYearly ? 'yearly' : 'monthly'}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#18181B] flex flex-col font-sans">
      <SiteHeader />

      <main className="flex-1 py-10 sm:py-14 px-4 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-8">
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#52525B] hover:text-[#18181B]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Plans</span>
          </Link>

          {/* Top Summary Card */}
          <div className="rounded-3xl border-2 border-[#18181B] bg-white p-6 sm:p-10 shadow-[6px_6px_0_0_#18181B] grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#18181B]/30 bg-[#F5F3FF] px-3 py-1 text-xs font-mono font-bold text-[#6D28D9]">
                  {categoryInfo.title}
                </span>
                <span className="rounded-full border border-zinc-200 bg-[#FAF9F7] px-3 py-1 text-xs font-semibold text-[#52525B]">
                  {categoryInfo.family}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18181B]">
                {plan.displayName || plan.name}
              </h1>

              <p className="text-sm sm:text-base text-[#52525B] leading-relaxed">
                {plan.tagline || 'Digital AI API gateway access provisioned electronically to your Customer Dashboard.'}
              </p>

              {/* Features */}
              <div className="space-y-2.5 pt-2">
                <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-[#18181B]">
                  Included Capabilities
                </h2>
                <ul className="space-y-2">
                  {(plan.features && plan.features.length > 0
                    ? plan.features
                    : [
                        `Quota: ${plan.tokenDisplay}`,
                        `Validity: ${activeValidity} Days`,
                        'Dedicated API Key (ld_live_...)',
                        'Real-time Usage & Order Receipt Tracking',
                      ]
                  ).map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-xs sm:text-sm text-[#52525B]">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right Purchase Box */}
            <div className="lg:col-span-5 rounded-2xl border-2 border-[#18181B] bg-[#FAF9F7] p-6 space-y-5">
              {hasYearly && (
                <div className="flex items-center gap-1 rounded-full border-2 border-[#18181B] bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setBillingPeriod('monthly')}
                    className={`flex-1 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      billingPeriod === 'monthly' ? 'bg-[#6D28D9] text-white' : 'text-[#52525B]'
                    }`}
                  >
                    Monthly (30d)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingPeriod('yearly')}
                    className={`flex-1 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      billingPeriod === 'yearly' ? 'bg-[#6D28D9] text-white' : 'text-[#52525B]'
                    }`}
                  >
                    Annual (365d)
                  </button>
                </div>
              )}

              <div className="space-y-1">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 block">
                  Customer Price
                </span>
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-4xl font-extrabold text-[#18181B] tabular-nums">
                    ₹{Number(activePrice).toLocaleString()}
                  </span>
                  {activeOriginal && activeOriginal > activePrice && (
                    <span className="text-base font-mono text-zinc-400 line-through">
                      ₹{Number(activeOriginal).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t-2 border-dashed border-[#18181B]/20 text-xs">
                <div className="p-3 rounded-xl bg-white border border-zinc-200">
                  <span className="text-[10px] font-mono uppercase text-zinc-500 block">Allocation</span>
                  <span className="font-bold text-[#18181B]">{plan.tokenDisplay}</span>
                </div>
                <div className="p-3 rounded-xl bg-white border border-zinc-200">
                  <span className="text-[10px] font-mono uppercase text-zinc-500 block">Validity</span>
                  <span className="font-bold text-[#18181B]">{activeValidity} Days</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handlePurchase}
                className="ax-pill-accent w-full py-3 text-sm"
              >
                <span>Purchase Plan</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-[11px] text-[#52525B] text-center leading-relaxed">
                100% digital service. API key provisioned to your Customer Dashboard upon payment confirmation.
              </p>
            </div>
          </div>

          {/* Specifications Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border-2 border-[#18181B]/80 bg-white p-5 space-y-2 shadow-[3px_3px_0_0_#18181B]">
              <div className="flex items-center gap-2 font-display font-extrabold text-[#18181B]">
                <Key className="w-4 h-4 text-[#6D28D9]" />
                <span>Activation Process</span>
              </div>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Complete checkout to record your order. Automated provisioning activates your plan and makes your API key available under Dashboard → Orders &amp; API Keys.
              </p>
            </div>

            <div className="rounded-2xl border-2 border-[#18181B]/80 bg-white p-5 space-y-2 shadow-[3px_3px_0_0_#18181B]">
              <div className="flex items-center gap-2 font-display font-extrabold text-[#18181B]">
                <Terminal className="w-4 h-4 text-[#6D28D9]" />
                <span>Compatibility</span>
              </div>
              <p className="text-xs text-[#52525B] leading-relaxed">
                Works with Anthropic &amp; OpenAI compatible SDKs, Claude Code CLI, Cursor, Windsurf, Python, Node.js, and cURL using base URL <code className="font-mono text-[#18181B]">https://lightningapi.pro</code>.
              </p>
            </div>

            <div className="rounded-2xl border-2 border-[#18181B]/80 bg-white p-5 space-y-2 shadow-[3px_3px_0_0_#18181B]">
              <div className="flex items-center gap-2 font-display font-extrabold text-[#18181B]">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span>Usage Limitations</span>
              </div>
              <p className="text-xs text-[#52525B] leading-relaxed">
                {categoryInfo.limitations}
              </p>
            </div>
          </div>

          {/* Relevant FAQs */}
          <div className="rounded-2xl border-2 border-[#18181B] bg-white p-6 space-y-4 shadow-[4px_4px_0_0_#18181B]">
            <h2 className="font-display text-xl font-extrabold text-[#18181B]">
              Plan Questions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#FAF9F7] border border-zinc-200 space-y-1">
                <p className="font-bold text-[#18181B]">Do plans auto-renew automatically?</p>
                <p className="text-[#52525B]">No. Prepaid plans are one-time purchases for the stated validity period and do not auto-charge your card or UPI.</p>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF9F7] border border-zinc-200 space-y-1">
                <p className="font-bold text-[#18181B]">What if activation is delayed?</p>
                <p className="text-[#52525B]">You can click Retry in Dashboard → Orders or contact support@lightningapi.pro with your Order ID.</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
      <SupportWidget />

      {checkoutPlan && (
        <CheckoutModal
          onClose={() => setCheckoutPlan(null)}
          plan={checkoutPlan}
        />
      )}
    </div>
  );
};

export default PlanDetailPage;
