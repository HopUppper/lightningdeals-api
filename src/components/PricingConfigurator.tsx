import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Clock,
  CreditCard,
  Cpu,
  Sparkles,
  Server,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  X,
  RefreshCw,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { usePlans, PlanCategory, PlanItem } from '../context/PlansContext';
import { useAuth } from '../context/AuthContext';
import { CheckoutModal } from './CheckoutModal';
import {
  NormalizedModel,
  PLAN_CATEGORY_LABELS,
  normalizeModelsFromCatalog,
  getCompatibleCategoriesForModels,
  loadSelectedModelsForPricing,
  clearSelectedModelsForPricing,
  saveSelectedModelsForPricing,
} from '../utils/modelCatalogUtils';

interface CategoryDefinition {
  id: PlanCategory;
  label: string;
  shortTag: string;
  description: string;
  compatibleModelsText: string;
  icon: React.ComponentType<{ className?: string }>;
  limitations: string;
}

const CATEGORIES: CategoryDefinition[] = [
  {
    id: 'claude_max_rolling',
    label: 'Claude Max — Five-Hour Rolling Window',
    shortTag: 'Rolling Window',
    description: 'Access the configured Claude Max model cluster with a rolling usage window that refreshes every five hours.',
    compatibleModelsText: 'Claude Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5',
    icon: Clock,
    limitations: 'Continuous 5-hour rolling token ceiling; fixed 30-day or 365-day validity.',
  },
  {
    id: 'claude_openai_credits',
    label: 'API Credit Plans',
    shortTag: 'Claude + OpenAI Credits',
    description: 'Flexible API credit balance for compatible Claude and OpenAI models.',
    compatibleModelsText: 'Anthropic Claude & OpenAI GPT / o-series',
    icon: CreditCard,
    limitations: 'Deducted per request based on model input/output token rates until credit balance is depleted.',
  },
  {
    id: 'openai_tokens',
    label: 'OpenAI Token Plans',
    shortTag: 'OpenAI Tokens',
    description: 'Fixed token allowances for supported OpenAI-compatible models.',
    compatibleModelsText: 'GPT-4o, GPT-4.5, o1, o3-mini',
    icon: Cpu,
    limitations: 'Dedicated to OpenAI models only; fixed consumable token quota.',
  },
  {
    id: 'claude_tokens',
    label: 'Claude Token Plans',
    shortTag: 'Claude Tokens',
    description: 'Dedicated token-based access for supported Claude models.',
    compatibleModelsText: 'Claude Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5',
    icon: Sparkles,
    limitations: 'Dedicated to Claude models only; fixed consumable token quota.',
  },
  {
    id: 'local_models_tokens',
    label: 'Local Models Token Plans',
    shortTag: 'Open-Weight & Local',
    description: 'Access supported open-weight and additional model families through dedicated token allocations.',
    compatibleModelsText: 'DeepSeek, Gemini, Grok, Qwen, GLM, Kimi, MiniMax',
    icon: Server,
    limitations: 'Dedicated to open-weight & multi-lab models; fixed consumable token quota.',
  },
];

export const PricingConfigurator: React.FC = () => {
  const { plans, loading, error, refetch } = usePlans();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [allModels, setAllModels] = useState<NormalizedModel[]>(() => normalizeModelsFromCatalog());
  const [carriedModelIds, setCarriedModelIds] = useState<string[]>(() => {
    const urlModel = searchParams.get('model');
    if (urlModel) return [urlModel];
    return loadSelectedModelsForPricing();
  });

  const [selectedCategory, setSelectedCategory] = useState<PlanCategory>('claude_max_rolling');
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [checkoutPlan, setCheckoutPlan] = useState<PlanItem | null>(null);

  // Sync live models for accurate compatibility checks
  useEffect(() => {
    fetch('/v1/models')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json && Array.isArray(json.data) && json.data.length > 0) {
          setAllModels(normalizeModelsFromCatalog(json.data));
        }
      })
      .catch(() => {});
  }, []);

  const carriedModels = useMemo(
    () => allModels.filter((m) => carriedModelIds.some((id) => id.toLowerCase() === m.model_id.toLowerCase())),
    [allModels, carriedModelIds]
  );

  const compatibleCategories = useMemo(
    () => getCompatibleCategoriesForModels(carriedModels),
    [carriedModels]
  );

  // Initialize category from URL ?category=... or compatible categories from /models
  useEffect(() => {
    const urlCat = searchParams.get('category') as PlanCategory | null;
    if (urlCat && CATEGORIES.some((c) => c.id === urlCat)) {
      setSelectedCategory(urlCat);
      return;
    }
    if (carriedModels.length > 0 && compatibleCategories.length > 0) {
      if (!compatibleCategories.includes(selectedCategory)) {
        setSelectedCategory(compatibleCategories[0]);
      }
    }
  }, [searchParams, carriedModels, compatibleCategories]);

  // Filter active plans strictly for selectedCategory
  const categoryPlans = useMemo(() => {
    return plans
      .filter((p) => {
        if (p.enabled === false || p.priceInr <= 0) return false;
        const name = (p.name || '').toLowerCase();
        const slug = (p.slug || '').toLowerCase();
        if (name.includes('trial') || slug.includes('trial')) return false;

        if (p.planCategory) return p.planCategory === selectedCategory;
        if (selectedCategory === 'claude_max_rolling') return p.planType === 'window' || !p.planType;
        if (selectedCategory === 'claude_openai_credits') return p.planType === 'credit';
        if (selectedCategory === 'openai_tokens') return p.planType === 'token' && (name.includes('openai') || slug.includes('openai'));
        if (selectedCategory === 'claude_tokens') return p.planType === 'token' && (name.includes('claude') || slug.includes('claude'));
        if (selectedCategory === 'local_models_tokens') return p.planType === 'token' && (name.includes('local') || slug.includes('local'));
        return false;
      })
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.priceInr - b.priceInr);
  }, [plans, selectedCategory]);

  // Auto-select featured or first plan when category changes if current selection isn't in categoryPlans
  useEffect(() => {
    if (categoryPlans.length === 0) {
      setSelectedPlanId(null);
      return;
    }
    if (!selectedPlanId || !categoryPlans.some((p) => p.id === selectedPlanId)) {
      const featured = categoryPlans.find((p) => p.featured);
      setSelectedPlanId((featured || categoryPlans[0]).id);
    }
  }, [categoryPlans, selectedPlanId]);

  const selectedPlan = useMemo(
    () => categoryPlans.find((p) => p.id === selectedPlanId) || null,
    [categoryPlans, selectedPlanId]
  );

  const selectedCategoryMeta = useMemo(
    () => CATEGORIES.find((c) => c.id === selectedCategory) || CATEGORIES[0],
    [selectedCategory]
  );

  const hasAnnualOption = useMemo(
    () =>
      selectedCategory === 'claude_max_rolling' &&
      categoryPlans.some((p) => Boolean(p.annualPriceInr && p.annualPriceInr > 0)),
    [selectedCategory, categoryPlans]
  );

  const effectiveBillingPeriod: 'monthly' | 'yearly' =
    hasAnnualOption && billingPeriod === 'yearly' ? 'yearly' : 'monthly';

  const getPlanDisplayValues = (p: PlanItem) => {
    const isYearly = effectiveBillingPeriod === 'yearly' && Boolean(p.annualPriceInr && p.annualPriceInr > 0);
    const priceInr = isYearly ? Number(p.annualPriceInr) : Number(p.priceInr);
    const validityDays = isYearly ? Number(p.annualValidityDays || 365) : Number(p.validityDays || 30);
    const isRolling = p.planCategory === 'claude_max_rolling';
    const originalPriceInr = isRolling
      ? isYearly
        ? p.annualOriginalPriceInr
        : p.originalPriceInr
      : undefined;

    let allocationLabel = p.tokenDisplay;
    if (p.planCategory === 'claude_openai_credits') {
      if (p.creditAmountInr && p.creditAmountInr > 0) {
        allocationLabel = `₹${Number(p.creditAmountInr).toLocaleString()} API Credits`;
      } else if (p.creditAmountUsd && p.creditAmountUsd > 0) {
        allocationLabel = `$${Number(p.creditAmountUsd).toLocaleString()} API Credits`;
      }
    }

    return { priceInr, validityDays, originalPriceInr, allocationLabel, isYearly };
  };

  const handleRemoveCarriedModel = (id: string) => {
    const next = carriedModelIds.filter((m) => m.toLowerCase() !== id.toLowerCase());
    setCarriedModelIds(next);
    saveSelectedModelsForPricing(next);
    if (searchParams.has('model')) {
      searchParams.delete('model');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleClearCarriedModels = () => {
    setCarriedModelIds([]);
    clearSelectedModelsForPricing();
    if (searchParams.has('model')) {
      searchParams.delete('model');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleProceedToCheckout = () => {
    if (!selectedPlan) return;
    const { priceInr, validityDays, isYearly } = getPlanDisplayValues(selectedPlan);
    const payload: PlanItem = {
      ...selectedPlan,
      priceInr,
      validityDays,
    };

    if (user) {
      setCheckoutPlan(payload);
    } else {
      navigate(`/register?plan=${selectedPlan.id}&billing=${isYearly ? 'yearly' : 'monthly'}`);
    }
  };

  const hasIncompatibility = carriedModels.length > 0 && compatibleCategories.length === 0;

  return (
    <div className="space-y-8">
      {/* Carried-over Model Selection Banner (Part 3) */}
      {carriedModels.length > 0 && (
        <div
          className={`rounded-2xl border-2 p-4 sm:p-5 shadow-[4px_4px_0_0_#18181B] space-y-3 ${
            hasIncompatibility ? 'border-amber-500 bg-amber-50' : 'border-[#18181B] bg-[#F5F3FF]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#6D28D9] block">
                Pre-selected from Models Directory
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {carriedModels.map((m) => (
                  <span
                    key={m.model_id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#18181B] bg-white px-3 py-1 text-xs font-bold text-[#18181B]"
                  >
                    <span>{m.display_name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCarriedModel(m.model_id)}
                      className="text-zinc-400 hover:text-rose-600 cursor-pointer"
                      aria-label={`Remove ${m.display_name}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={handleClearCarriedModels}
              className="text-xs font-bold text-[#6D28D9] hover:underline shrink-0 self-start sm:self-center cursor-pointer"
            >
              Clear model filter
            </button>
          </div>

          {hasIncompatibility ? (
            <div className="flex items-start gap-2 text-xs text-amber-900 bg-white/80 border border-amber-300 rounded-xl p-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                The selected models do not share a single compatible billing category (for example, OpenAI/Claude models and open-weight Local Models use separate token plans). Remove one or more models above, or clear the model filter to browse all plans.
              </span>
            </div>
          ) : (
            <p className="text-xs text-[#52525B]">
              Showing compatible billing categories for your selection. Incompatible categories are disabled below.
            </p>
          )}
        </div>
      )}

      {/* Main Two-Column Configurator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Step 1 & Step 2 */}
        <div className="lg:col-span-8 space-y-10 min-w-0">
          {/* STEP 1 — Choose your models (5 Billing Categories) */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-1">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                  Step 01 — Choose your models
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                  Select a billing architecture
                </h2>
              </div>
              <Link to="/models" className="text-xs font-bold text-[#6D28D9] hover:underline shrink-0">
                Browse Models →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isSelected = selectedCategory === cat.id && !hasIncompatibility;
                const isCompatible =
                  carriedModels.length === 0 || compatibleCategories.includes(cat.id);

                return (
                  <button
                    key={cat.id}
                    type="button"
                    disabled={!isCompatible}
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setBillingPeriod('monthly');
                    }}
                    aria-pressed={isSelected}
                    className={`text-left rounded-2xl border-2 p-5 transition-all flex flex-col justify-between gap-3 ${
                      !isCompatible
                        ? 'opacity-45 cursor-not-allowed border-zinc-200 bg-zinc-50'
                        : isSelected
                        ? 'border-[#6D28D9] bg-[#F5F3FF]/60 shadow-[4px_4px_0_0_#6D28D9] cursor-pointer'
                        : 'border-[#18181B]/80 bg-white shadow-[3px_3px_0_0_#18181B] hover:-translate-y-0.5 cursor-pointer'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-9 h-9 rounded-xl bg-white border-2 border-[#18181B] flex items-center justify-center text-[#6D28D9] shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="rounded-full bg-white border border-zinc-300 px-2.5 py-0.5 text-[10px] font-mono font-bold text-[#18181B]">
                          {cat.shortTag}
                        </span>
                      </div>

                      <h3 className="font-display text-base sm:text-lg font-extrabold text-[#18181B] leading-snug">
                        {cat.label}
                      </h3>
                      <p className="text-xs text-[#52525B] leading-relaxed">
                        {cat.description}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-dashed border-zinc-300 text-[11px] text-[#52525B]">
                      <strong className="text-[#18181B]">Models:</strong> {cat.compatibleModelsText}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* STEP 2 — Dynamically Display Compatible Plans */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                  Step 02 — Select your plan
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                  {selectedCategoryMeta.label}
                </h2>
              </div>

              {hasAnnualOption && !hasIncompatibility && (
                <div className="inline-flex items-center rounded-full border-2 border-[#18181B] bg-white p-1 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setBillingPeriod('monthly')}
                    className={`px-3.5 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      effectiveBillingPeriod === 'monthly'
                        ? 'bg-[#6D28D9] text-white'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingPeriod('yearly')}
                    className={`px-3.5 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      effectiveBillingPeriod === 'yearly'
                        ? 'bg-[#6D28D9] text-white'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    Annual
                  </button>
                </div>
              )}
            </div>

            {hasIncompatibility ? (
              <div className="rounded-2xl border-2 border-zinc-200 bg-white p-8 text-center space-y-3">
                <p className="font-display text-lg font-extrabold text-[#18181B]">
                  Adjust model selection to view compatible packages
                </p>
                <p className="text-xs sm:text-sm text-[#52525B]">
                  No single package supports all currently selected models together.
                </p>
                <button
                  type="button"
                  onClick={handleClearCarriedModels}
                  className="ax-pill-accent px-5 py-2 text-xs"
                >
                  Clear Model Filter
                </button>
              </div>
            ) : loading && categoryPlans.length === 0 ? (
              <div className="rounded-2xl border-2 border-zinc-200 bg-white p-10 text-center text-xs font-mono text-[#52525B] flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-[#6D28D9]" />
                <span>Loading configured plans...</span>
              </div>
            ) : error && categoryPlans.length === 0 ? (
              <div className="rounded-2xl border-2 border-rose-200 bg-rose-50 p-8 text-center space-y-3">
                <p className="text-sm font-bold text-rose-800">{error}</p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="ax-pill-secondary px-4 py-2 text-xs"
                >
                  Retry Loading Plans
                </button>
              </div>
            ) : categoryPlans.length === 0 ? (
              <div className="rounded-2xl border-2 border-zinc-200 bg-white p-8 text-center space-y-2">
                <p className="font-display text-lg font-extrabold text-[#18181B]">
                  No active packages in this category
                </p>
                <p className="text-xs text-[#52525B]">
                  Please select another billing category above or contact support.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {categoryPlans.map((plan) => {
                  const isSelected = selectedPlanId === plan.id;
                  const { priceInr, validityDays, originalPriceInr, allocationLabel } =
                    getPlanDisplayValues(plan);

                  return (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`rounded-2xl border-2 p-5 sm:p-6 flex flex-col justify-between gap-4 cursor-pointer transition-all relative ${
                        isSelected
                          ? 'border-[#6D28D9] bg-white shadow-[5px_5px_0_0_#6D28D9]'
                          : 'border-[#18181B]/80 bg-white shadow-[3px_3px_0_0_#18181B] hover:-translate-y-0.5'
                      }`}
                    >
                      {/* Admin-configured featured highlight only */}
                      {plan.featured && (
                        <span className="absolute -top-3 right-4 rounded-full border-2 border-[#18181B] bg-[#F5F3FF] px-3 py-0.5 text-[10px] font-mono font-bold text-[#6D28D9] shadow-[2px_2px_0_0_#18181B]">
                          RECOMMENDED
                        </span>
                      )}

                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-xl font-extrabold text-[#18181B]">
                              {plan.displayName || plan.name}
                            </h3>
                            <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                              {plan.tagline}
                            </p>
                          </div>
                        </div>

                        {/* Allowance & Validity */}
                        <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-[#FAF9F7] border border-zinc-200 p-3 text-xs">
                          <div>
                            <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                              Allocation
                            </span>
                            <span className="font-bold text-[#18181B]">{allocationLabel}</span>
                          </div>
                          <div>
                            <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                              Validity
                            </span>
                            <span className="font-bold text-[#18181B]">{validityDays} Days</span>
                          </div>
                        </div>

                        {/* Supported Model Families & Limitations */}
                        <div className="space-y-1.5 text-[11px] text-[#52525B]">
                          <p>
                            <strong className="text-[#18181B]">Models:</strong>{' '}
                            {selectedCategoryMeta.compatibleModelsText}
                          </p>
                          <p className="flex items-start gap-1.5">
                            <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                            <span>{selectedCategoryMeta.limitations}</span>
                          </p>
                        </div>
                      </div>

                      {/* Price & Select Button */}
                      <div className="pt-4 border-t-2 border-dashed border-[#18181B]/15 flex items-center justify-between gap-3">
                        <div className="flex items-baseline gap-2">
                          <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B] tabular-nums">
                            ₹{priceInr.toLocaleString()}
                          </span>
                          {originalPriceInr && originalPriceInr > priceInr && (
                            <span className="text-xs font-mono text-zinc-400 line-through">
                              ₹{Number(originalPriceInr).toLocaleString()}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPlanId(plan.id);
                          }}
                          className={`px-4 py-2 rounded-full text-xs font-bold border-2 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#6D28D9] text-white border-[#18181B]'
                              : 'bg-[#FAF9F7] text-[#18181B] border-[#18181B] hover:bg-[#F3F2EF]'
                          }`}
                        >
                          {isSelected ? 'Selected ✓' : 'Select Plan'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Mobile-only Quick Checkout CTA below package cards */}
            {selectedPlan && !hasIncompatibility && (
              <div className="lg:hidden pt-2">
                <button
                  type="button"
                  onClick={handleProceedToCheckout}
                  className="ax-pill-accent w-full py-3 text-sm"
                >
                  <span>
                    Proceed to Checkout · ₹{getPlanDisplayValues(selectedPlan).priceInr.toLocaleString()}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Step 3 — Dynamic Order Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 min-w-0">
          <div className="rounded-3xl border-2 border-[#18181B] bg-white p-6 shadow-[6px_6px_0_0_#18181B] space-y-5">
            <div className="border-b-2 border-dashed border-[#18181B]/15 pb-4 space-y-1">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                Step 03 — Review &amp; Purchase
              </span>
              <h2 className="font-display text-2xl font-extrabold text-[#18181B]">
                Order Summary
              </h2>
            </div>

            {selectedPlan && !hasIncompatibility ? (
              (() => {
                const { priceInr, validityDays, allocationLabel } = getPlanDisplayValues(selectedPlan);
                return (
                  <>
                    <div className="space-y-3 text-xs">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#52525B]">Billing Category</span>
                        <span className="font-bold text-[#18181B] text-right">
                          {PLAN_CATEGORY_LABELS[selectedCategory]}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#52525B]">Model Access</span>
                        <span className="font-semibold text-[#18181B] text-right max-w-[190px]">
                          {carriedModels.length > 0
                            ? carriedModels.map((m) => m.display_name).join(', ')
                            : selectedCategoryMeta.compatibleModelsText}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#52525B]">Selected Package</span>
                        <span className="font-bold text-[#18181B] text-right">
                          {selectedPlan.displayName || selectedPlan.name}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#52525B]">Allocation</span>
                        <span className="font-bold text-[#6D28D9] text-right">{allocationLabel}</span>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#52525B]">Plan Validity</span>
                        <span className="font-bold text-[#18181B] text-right">{validityDays} Days</span>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#52525B]">Taxes &amp; Fees</span>
                        <span className="font-medium text-[#18181B] text-right">Included</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t-2 border-dashed border-[#18181B]/20 flex items-baseline justify-between">
                      <span className="text-sm font-bold text-[#18181B]">Total Payable</span>
                      <span className="font-display text-3xl font-extrabold text-[#18181B] tabular-nums">
                        ₹{priceInr.toLocaleString()}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleProceedToCheckout}
                      className="ax-pill-accent w-full py-3.5 text-sm"
                    >
                      <span>Proceed to Checkout</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <div className="space-y-2 pt-2 text-[11px] text-[#52525B]">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Digital API key provisioned to Customer Dashboard</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>No unauthorized recurring auto-renewals</span>
                      </div>
                    </div>
                  </>
                );
              })()
            ) : (
              <div className="py-6 text-center space-y-2 text-xs text-[#52525B]">
                <p className="font-bold text-[#18181B]">No package selected</p>
                <p>Select a compatible billing category and package on the left to review your order summary.</p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {checkoutPlan && (
        <CheckoutModal
          plan={checkoutPlan}
          onClose={() => setCheckoutPlan(null)}
        />
      )}
    </div>
  );
};

export default PricingConfigurator;
