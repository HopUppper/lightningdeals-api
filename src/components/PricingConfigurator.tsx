import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Check,
  AlertTriangle,
  ArrowRight,
  X,
  RefreshCw,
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
}

const CATEGORIES: CategoryDefinition[] = [
  {
    id: 'claude_max_rolling',
    label: 'Claude Max (5-Hour Rolling)',
    shortTag: '5h Rolling Window',
    description: 'Claude Opus 5.5, Claude Sonnet 5.5, Claude Haiku 5.5, Fable 5',
    compatibleModelsText: 'Anthropic Claude cluster',
  },
  {
    id: 'claude_openai_credits',
    label: 'API Credit Plans',
    shortTag: 'Claude + OpenAI Credits',
    description: 'Flexible API credit balance for compatible Claude & OpenAI models',
    compatibleModelsText: 'Anthropic Claude & OpenAI GPT / o-series',
  },
  {
    id: 'openai_tokens',
    label: 'OpenAI Token Plans',
    shortTag: 'OpenAI Tokens',
    description: 'GPT-6 Luna, GPT-6 Sol, GPT-5.6 Terra & OpenAI models',
    compatibleModelsText: 'OpenAI models',
  },
  {
    id: 'claude_tokens',
    label: 'Claude Token Plans',
    shortTag: 'Claude Tokens',
    description: 'Dedicated consumable token packs for supported Claude models',
    compatibleModelsText: 'Anthropic Claude models',
  },
  {
    id: 'local_models_tokens',
    label: 'Local & Open-Weight Models',
    shortTag: 'Local Models Tokens',
    description: 'GLM, DeepSeek, Gemini, Grok, Qwen, Kimi, MiniMax & media',
    compatibleModelsText: 'Open-weight & multi-lab models',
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
    <div className="space-y-6">
      {/* Carried-over Model Selection Banner */}
      {carriedModels.length > 0 && (
        <div
          className={`rounded-2xl border p-4 sm:p-5 shadow-xs space-y-3 ${
            hasIncompatibility ? 'border-amber-300 bg-amber-50' : 'border-violet-200 bg-[#F5F3FF]/70'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#6D28D9] block">
                Pre-selected from Models Directory
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {carriedModels.map((m) => (
                  <span
                    key={m.model_id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#18181B]"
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
              className="text-xs font-semibold text-[#6D28D9] hover:underline shrink-0 self-start sm:self-center cursor-pointer"
            >
              Clear model filter
            </button>
          </div>

          {hasIncompatibility && (
            <div className="flex items-start gap-2 text-xs text-amber-900 bg-white border border-amber-200 rounded-xl p-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                The selected models do not share a single compatible billing category (for example, OpenAI/Claude models and open-weight Local Models use separate token plans). Remove one or more models above, or clear the model filter to browse all plans.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Main Two-Column Configurator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Step (1) & Step (2) Cards */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          {/* STEP 1 Card */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-7 shadow-xs space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-full bg-[#6D28D9] text-white text-xs font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#18181B]">
                Which models will you use most?
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {CATEGORIES.map((cat) => {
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
                    className={`text-left rounded-xl border p-4 transition-all flex flex-col justify-between gap-2 ${
                      !isCompatible
                        ? 'opacity-45 cursor-not-allowed border-zinc-200 bg-zinc-50'
                        : isSelected
                        ? 'border-2 border-[#6D28D9] bg-[#F5F3FF]/50 shadow-xs cursor-pointer'
                        : 'border-zinc-200 bg-white hover:border-zinc-300 cursor-pointer'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm sm:text-base font-bold text-[#18181B]">
                          {cat.label}
                        </h3>
                      </div>
                      <p className="text-xs text-[#52525B] leading-relaxed">
                        {cat.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-[#52525B]">
              Want to inspect model capabilities and context windows first?{' '}
              <Link to="/models" className="font-semibold text-[#6D28D9] hover:underline">
                Explore all 71 models →
              </Link>
            </p>
          </section>

          {/* STEP 2 Card */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-7 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-full bg-[#6D28D9] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#18181B]">
                    Pick a size
                  </h2>
                  <p className="text-xs text-[#52525B]">{selectedCategoryMeta.label}</p>
                </div>
              </div>

              {hasAnnualOption && !hasIncompatibility && (
                <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-[#F8F8FA] p-1 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setBillingPeriod('monthly')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                      effectiveBillingPeriod === 'monthly'
                        ? 'bg-white text-[#18181B] shadow-2xs border border-zinc-200'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingPeriod('yearly')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                      effectiveBillingPeriod === 'yearly'
                        ? 'bg-white text-[#18181B] shadow-2xs border border-zinc-200'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    Annual
                  </button>
                </div>
              )}
            </div>

            {hasIncompatibility ? (
              <div className="rounded-xl border border-zinc-200 bg-[#F8F8FA] p-6 text-center space-y-2.5">
                <p className="text-sm font-bold text-[#18181B]">
                  Adjust model selection to view compatible packages
                </p>
                <p className="text-xs text-[#52525B]">
                  No single package supports all currently selected models together.
                </p>
                <button
                  type="button"
                  onClick={handleClearCarriedModels}
                  className="px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer"
                >
                  Clear Model Filter
                </button>
              </div>
            ) : loading && categoryPlans.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-[#F8F8FA] p-8 text-center text-xs font-mono text-[#52525B] flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-[#6D28D9]" />
                <span>Loading configured plans...</span>
              </div>
            ) : error && categoryPlans.length === 0 ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
                <p className="text-sm font-semibold text-rose-800">{error}</p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="px-4 py-2 rounded-lg border border-zinc-300 bg-white text-xs font-semibold cursor-pointer"
                >
                  Retry Loading Plans
                </button>
              </div>
            ) : categoryPlans.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-[#F8F8FA] p-6 text-center text-xs text-[#52525B]">
                No active packages found in this category.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categoryPlans.map((plan) => {
                  const isSelected = selectedPlanId === plan.id;
                  const { priceInr, validityDays, originalPriceInr, allocationLabel } =
                    getPlanDisplayValues(plan);

                  return (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`rounded-xl border p-4 sm:p-5 flex flex-col justify-between gap-4 cursor-pointer transition-all relative ${
                        isSelected
                          ? 'border-2 border-[#6D28D9] bg-[#F5F3FF]/35 shadow-xs'
                          : 'border-zinc-200 bg-white hover:border-zinc-300'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base sm:text-lg font-bold text-[#18181B]">
                              {plan.displayName || plan.name}
                            </h3>
                            <p className="text-xs text-[#52525B] mt-0.5 leading-relaxed">
                              {plan.tagline}
                            </p>
                          </div>
                          {plan.featured && (
                            <span className="shrink-0 rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-2.5 py-0.5 text-[10px] font-semibold text-[#6D28D9]">
                              Recommended
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F8F8FA] border border-zinc-200/80 p-2.5 text-xs">
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                              Allocation
                            </span>
                            <span className="font-semibold text-[#18181B]">{allocationLabel}</span>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                              Validity
                            </span>
                            <span className="font-semibold text-[#18181B]">{validityDays} Days</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-3">
                        <div className="flex items-baseline gap-2">
                          <span className="font-display text-2xl font-extrabold text-[#18181B] tabular-nums">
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
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#6D28D9] text-white'
                              : 'bg-[#F8F8FA] text-[#18181B] border border-zinc-200 hover:bg-zinc-100'
                          }`}
                        >
                          {isSelected ? 'Selected' : 'Select'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Mobile-only quick checkout CTA */}
            {selectedPlan && !hasIncompatibility && (
              <div className="lg:hidden pt-1">
                <button
                  type="button"
                  onClick={handleProceedToCheckout}
                  className="w-full py-3 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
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

        {/* Right Sticky Column: "Your order" Summary Card */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 min-w-0">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-5">
            <h2 className="font-display text-lg font-bold text-[#18181B]">
              Your order
            </h2>

            {selectedPlan && !hasIncompatibility ? (
              (() => {
                const { priceInr, validityDays, allocationLabel } = getPlanDisplayValues(selectedPlan);
                return (
                  <>
                    <div className="space-y-3 text-xs">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#52525B]">Key type</span>
                        <span className="font-medium text-[#18181B] text-right">
                          {PLAN_CATEGORY_LABELS[selectedCategory]}
                        </span>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#52525B]">Plan</span>
                        <span className="font-medium text-[#18181B] text-right">
                          {selectedPlan.displayName || selectedPlan.name}
                        </span>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#52525B]">Allocation</span>
                        <span className="font-semibold text-[#6D28D9] text-right">
                          {allocationLabel}
                        </span>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#52525B]">Validity</span>
                        <span className="font-medium text-[#18181B] text-right">
                          {validityDays} Days
                        </span>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#52525B]">Renews</span>
                        <span className="font-bold text-[#18181B] text-right">Never</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-dashed border-zinc-200 flex items-baseline justify-between">
                      <span className="text-sm font-bold text-[#18181B]">You pay</span>
                      <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B] tabular-nums">
                        ₹{priceInr.toLocaleString()}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleProceedToCheckout}
                      className="w-full py-3 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>Proceed to Checkout</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </>
                );
              })()
            ) : (
              <div className="space-y-4">
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#52525B]">Key type</span>
                    <span className="text-[#52525B]">Pick what you run</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#52525B]">Plan</span>
                    <span className="text-[#52525B]">Pick a size</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#52525B]">Renews</span>
                    <span className="font-bold text-[#18181B]">Never</span>
                  </div>
                </div>
                <div className="pt-4 border-t border-dashed border-zinc-200 flex items-center justify-between">
                  <span className="text-sm font-bold text-[#18181B]">You pay</span>
                  <span className="font-display text-2xl font-extrabold text-[#18181B]">—</span>
                </div>
              </div>
            )}

            {/* Trust & Policy Checkmark List */}
            <ul className="pt-3 border-t border-zinc-100 space-y-2.5 text-xs text-[#52525B]">
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#6D28D9] shrink-0 mt-0.5" />
                <span>Pay with UPI and cards via PayU on their secure page</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#6D28D9] shrink-0 mt-0.5" />
                <span>
                  Failed activation &amp; duplicate charge protection.{' '}
                  <Link to="/refund" className="text-[#6D28D9] underline">
                    Policy
                  </Link>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#6D28D9] shrink-0 mt-0.5" />
                <span>Key delivered to your Customer Dashboard after payment</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#6D28D9] shrink-0 mt-0.5" />
                <span>
                  Prompts pass through, never stored or sold.{' '}
                  <Link to="/privacy" className="text-[#6D28D9] underline">
                    Privacy
                  </Link>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#6D28D9] shrink-0 mt-0.5" />
                <span>
                  Live gateway health &amp; telemetry.{' '}
                  <Link to="/status" className="text-[#6D28D9] underline">
                    Live status
                  </Link>
                </span>
              </li>
            </ul>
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
