import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Check,
  Copy,
  Cpu,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  X,
  SlidersHorizontal,
  Sparkles,
  Wrench,
  Eye,
  Zap,
  Braces,
  CheckSquare,
  Square,
  RefreshCw,
  LayoutGrid,
  List,
} from 'lucide-react';
import {
  NormalizedModel,
  PROVIDER_SECTIONS,
  PLAN_CATEGORY_LABELS,
  normalizeModelsFromCatalog,
  saveSelectedModelsForPricing,
  getCompatibleCategoriesForModels,
} from '../utils/modelCatalogUtils';
import type { PlanCategory } from '../context/PlansContext';

type SortOption = 'default' | 'name_asc' | 'name_desc' | 'context_desc' | 'price_asc';

const BILLING_FILTER_OPTIONS: { id: PlanCategory; label: string }[] = [
  { id: 'claude_max_rolling', label: '5-Hour Rolling Window' },
  { id: 'claude_openai_credits', label: 'API Credit Plan' },
  { id: 'openai_tokens', label: 'OpenAI Token Plan' },
  { id: 'claude_tokens', label: 'Claude Token Plan' },
  { id: 'local_models_tokens', label: 'Local Models Token Plan' },
];

const CAPABILITY_OPTIONS = [
  { id: 'reasoning', label: 'Reasoning', icon: Sparkles },
  { id: 'tools', label: 'Tool calling', icon: Wrench },
  { id: 'vision', label: 'Image input', icon: Eye },
  { id: 'structured_output', label: 'Structured output', icon: Braces },
  { id: 'streaming', label: 'Streaming', icon: Zap },
] as const;

export const ModelCatalog: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [models, setModels] = useState<NormalizedModel[]>(() => normalizeModelsFromCatalog());
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<string>('all');
  const [selectedCapability, setSelectedCapability] = useState<string>('all');
  const [selectedPlanType, setSelectedPlanType] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  const [collapsedProviders, setCollapsedProviders] = useState<Record<string, boolean>>({});
  const [expandedShowAll, setExpandedShowAll] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [detailModel, setDetailModel] = useState<NormalizedModel | null>(null);
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);

  const fetchCatalog = async () => {
    setLoading(true);
    try {
      const res = await fetch('/v1/models');
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.data) && json.data.length > 0) {
          setModels(normalizeModelsFromCatalog(json.data));
        }
      }
    } catch {
      // Exact 71-model repertoire remains active
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
    const timer = setInterval(fetchCatalog, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const paramModel = searchParams.get('model');
    if (paramModel && models.length > 0) {
      const found = models.find((m) => m.model_id.toLowerCase() === paramModel.toLowerCase());
      if (found) setDetailModel(found);
    }
  }, [searchParams, models]);

  const handleCopyId = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleSelectModel = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSelectedModelIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openDetailModal = (m: NormalizedModel) => {
    setDetailModel(m);
    setSearchParams({ model: m.model_id }, { replace: true });
  };

  const closeDetailModal = () => {
    setDetailModel(null);
    if (searchParams.has('model')) {
      searchParams.delete('model');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleGoToCompatiblePlans = (modelIds: string[]) => {
    saveSelectedModelsForPricing(modelIds);
    navigate('/pricing');
  };

  const filteredModels = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = models.filter((m) => {
      if (q) {
        const matchName = m.display_name.toLowerCase().includes(q);
        const matchId = m.model_id.toLowerCase().includes(q);
        const matchProvider = m.provider.toLowerCase().includes(q);
        if (!matchName && !matchId && !matchProvider) return false;
      }
      if (selectedProvider !== 'all' && m.category_key !== selectedProvider) return false;
      if (selectedCapability !== 'all') {
        const capKey = selectedCapability as keyof NormalizedModel['capabilities'];
        if (!m.capabilities[capKey]) return false;
      }
      if (selectedPlanType !== 'all') {
        if (!m.supported_plan_types.includes(selectedPlanType as PlanCategory)) return false;
      }
      return true;
    });

    if (sortBy === 'name_asc') list.sort((a, b) => a.display_name.localeCompare(b.display_name));
    else if (sortBy === 'name_desc') list.sort((a, b) => b.display_name.localeCompare(a.display_name));
    else if (sortBy === 'context_desc') list.sort((a, b) => (b.context_window ?? 0) - (a.context_window ?? 0));
    else if (sortBy === 'price_asc') {
      list.sort((a, b) => {
        const pa = a.customer_pricing.input_price_per_1m ?? Number.MAX_SAFE_INTEGER;
        const pb = b.customer_pricing.input_price_per_1m ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    }

    return list;
  }, [models, searchQuery, selectedProvider, selectedCapability, selectedPlanType, sortBy]);

  const groupedSections = useMemo(() => {
    const groups = new Map<string, NormalizedModel[]>();
    for (const m of filteredModels) {
      const existing = groups.get(m.category_key) || [];
      existing.push(m);
      groups.set(m.category_key, existing);
    }

    return PROVIDER_SECTIONS
      .filter((sec) => (groups.get(sec.key)?.length || 0) > 0)
      .map((sec) => ({
        ...sec,
        models: groups.get(sec.key) || [],
      }));
  }, [filteredModels]);

  const selectedModelsList = useMemo(
    () => models.filter((m) => selectedModelIds.includes(m.model_id)),
    [models, selectedModelIds]
  );

  const commonCompatibleCategories = useMemo(
    () => getCompatibleCategoriesForModels(selectedModelsList),
    [selectedModelsList]
  );

  const toggleProviderCollapse = (key: string) => {
    setCollapsedProviders((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAllProviders = (collapse: boolean) => {
    const next: Record<string, boolean> = {};
    for (const sec of groupedSections) {
      next[sec.key] = collapse;
    }
    setCollapsedProviders(next);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedProvider('all');
    setSelectedCapability('all');
    setSelectedPlanType('all');
    setSortBy('default');
  };

  const formatRate = (val: number | null | undefined) => {
    if (val === null || val === undefined) return null;
    if (val === 0) return '$0';
    return `$${val}`;
  };

  const formatContext = (ctx: number | null | undefined) => {
    if (!ctx) return '—';
    if (ctx >= 1000000) return `${(ctx / 1000000).toFixed(ctx % 1000000 === 0 ? 0 : 2)}M`;
    if (ctx >= 1000) return `${Math.round(ctx / 1000)}k`;
    return ctx.toLocaleString();
  };

  return (
    <div className="space-y-6">
      {/* Minimal Single-Row Search & Filter Bar */}
      <div className="rounded-2xl border-2 border-[#18181B] bg-white p-3.5 sm:p-4 shadow-[4px_4px_0_0_#18181B] flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52525B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search models (e.g. claude-opus-5-5, gpt-4o, deepseek)..."
            className="w-full pl-10 pr-8 py-2.5 text-sm bg-[#FAF9F7] border border-zinc-300 rounded-xl focus:outline-none focus:border-[#6D28D9] text-[#18181B]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#18181B] cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <select
            value={selectedProvider}
            onChange={(e) => setSelectedProvider(e.target.value)}
            aria-label="Filter by provider"
            className="flex-1 sm:flex-initial px-3.5 py-2.5 text-xs sm:text-sm font-semibold bg-[#FAF9F7] border border-zinc-300 rounded-xl text-[#18181B] focus:outline-none focus:border-[#6D28D9] cursor-pointer"
          >
            <option value="all">All Providers ({models.length})</option>
            {PROVIDER_SECTIONS.map((sec) => {
              const count = models.filter((m) => m.category_key === sec.key).length;
              if (count === 0) return null;
              return (
                <option key={sec.key} value={sec.key}>
                  {sec.name} ({count})
                </option>
              );
            })}
          </select>

          <select
            value={selectedPlanType}
            onChange={(e) => setSelectedPlanType(e.target.value)}
            aria-label="Filter by plan type"
            className="flex-1 sm:flex-initial px-3.5 py-2.5 text-xs sm:text-sm font-semibold bg-[#FAF9F7] border border-zinc-300 rounded-xl text-[#18181B] focus:outline-none focus:border-[#6D28D9] cursor-pointer"
          >
            <option value="all">All Plans</option>
            {BILLING_FILTER_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>{opt.label}</option>
            ))}
          </select>

          {(searchQuery || selectedProvider !== 'all' || selectedPlanType !== 'all' || selectedCapability !== 'all') && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-2 text-xs font-bold text-[#6D28D9] hover:underline cursor-pointer shrink-0"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Empty State or Clean Provider Sections */}
      {groupedSections.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#18181B] bg-white p-12 text-center space-y-3 shadow-[4px_4px_0_0_#18181B]">
          <p className="font-display text-xl font-extrabold text-[#18181B]">No matching models found</p>
          <p className="text-sm text-[#52525B]">Try adjusting your search query or clearing active filters.</p>
          <button type="button" onClick={resetFilters} className="ax-pill-accent px-5 py-2.5 text-sm">
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedSections.map((section) => {
            const isCollapsed = Boolean(collapsedProviders[section.key]);
            const showAll = Boolean(expandedShowAll[section.key]);
            const visibleModels = showAll ? section.models : section.models.slice(0, 8);
            const hasMore = section.models.length > 8;

            return (
              <section
                key={section.key}
                id={`provider-${section.key}`}
                className="rounded-2xl border-2 border-[#18181B] bg-white shadow-[4px_4px_0_0_#18181B] overflow-hidden"
              >
                {/* Clean Provider Header */}
                <button
                  type="button"
                  onClick={() => toggleProviderCollapse(section.key)}
                  aria-expanded={!isCollapsed}
                  className="w-full px-5 sm:px-6 py-4 bg-[#FAF9F7] border-b-2 border-[#18181B] flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[#F3F2EF] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#18181B]">
                        {section.name}
                      </h2>
                      <span className="rounded-full bg-white border border-zinc-300 px-2.5 py-0.5 text-[11px] font-mono font-bold text-[#52525B]">
                        {section.models.length}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-[#52525B]">
                    {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                  </div>
                </button>

                {/* Spacious Editorial Rows */}
                {!isCollapsed && (
                  <div className="divide-y divide-[#18181B]/12">
                    {visibleModels.map((model) => {
                      const inRate = formatRate(model.customer_pricing.input_price_per_1m);
                      const outRate = formatRate(model.customer_pricing.output_price_per_1m);
                      const rateLabel = model.customer_pricing.price_per_image
                        ? model.customer_pricing.price_per_image
                        : model.customer_pricing.video_pricing
                        ? model.customer_pricing.video_pricing
                        : inRate && outRate
                        ? `${inRate} / ${outRate} per 1M`
                        : 'Plan-based';

                      return (
                        <div
                          key={model.model_id}
                          onClick={() => openDetailModal(model)}
                          className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-[#FAF9F7] transition-colors"
                        >
                          {/* Left: Name + Context + Short Note */}
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-base font-extrabold text-[#18181B]">
                                {model.display_name}
                              </h3>
                              <span className="text-xs font-mono text-[#52525B]">
                                · {formatContext(model.context_window)}
                              </span>
                            </div>
                            <p className="text-xs text-[#52525B] line-clamp-1 max-w-xl">
                              {model.description}
                            </p>
                          </div>

                          {/* Right: Copyable API ID + Rate */}
                          <div className="flex flex-wrap items-center gap-3 sm:justify-end shrink-0">
                            <button
                              type="button"
                              onClick={(e) => handleCopyId(e, model.model_id)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF9F7] hover:bg-[#F3F2EF] border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-bold text-[#6D28D9] cursor-pointer transition-colors"
                              title={`Copy ${model.model_id}`}
                            >
                              <span>{model.model_id}</span>
                              {copiedId === model.model_id ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3 text-zinc-500" />
                              )}
                            </button>
                            <span className="text-xs font-mono font-semibold text-[#18181B] min-w-[105px] sm:text-right">
                              {rateLabel}
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    {hasMore && (
                      <button
                        type="button"
                        onClick={() => setExpandedShowAll((prev) => ({ ...prev, [section.key]: !showAll }))}
                        className="w-full py-3 bg-[#FAF9F7] hover:bg-[#F3F2EF] text-xs font-bold text-[#6D28D9] cursor-pointer transition-colors"
                      >
                        {showAll
                          ? `Show fewer`
                          : `Show all ${section.models.length} models →`}
                      </button>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Model Detail Modal */}
      {detailModel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={closeDetailModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border-2 border-[#18181B] bg-white p-5 sm:p-8 shadow-[6px_6px_0_0_#18181B] max-h-[85dvh] overflow-y-auto space-y-5"
          >
            <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4">
              <div className="space-y-1 min-w-0">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                  {detailModel.provider}
                </span>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                  {detailModel.display_name}
                </h3>
                <div className="inline-flex items-center gap-2 rounded-lg bg-[#FAF9F7] border border-zinc-200 px-2.5 py-1 mt-1">
                  <code className="text-xs font-mono font-bold text-[#6D28D9]">
                    {detailModel.model_id}
                  </code>
                  <button
                    type="button"
                    onClick={(e) => handleCopyId(e, detailModel.model_id)}
                    className="text-xs font-bold text-zinc-600 hover:text-[#18181B] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === detailModel.model_id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === detailModel.model_id ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDetailModal}
                className="p-2 rounded-xl border border-zinc-200 hover:bg-[#F3F2EF] cursor-pointer"
                aria-label="Close model details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-[#52525B] leading-relaxed">
              {detailModel.description}
            </p>

            {/* Specs & Pricing */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-zinc-200 space-y-1">
                <span className="text-[10px] font-mono uppercase text-zinc-500 block">Limits</span>
                <span className="font-mono font-bold text-sm text-[#18181B] block">
                  {detailModel.context_window
                    ? `${detailModel.context_window.toLocaleString()} context tokens`
                    : 'Media generation model'}
                </span>
                {detailModel.max_output && (
                  <span className="font-mono text-[11px] text-[#52525B] block">
                    Max output: {detailModel.max_output.toLocaleString()} tokens
                  </span>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-zinc-200 space-y-1">
                <span className="text-[10px] font-mono uppercase text-zinc-500 block">Pricing</span>
                {detailModel.customer_pricing.price_per_image ? (
                  <span className="font-mono font-bold text-sm text-[#18181B]">
                    {detailModel.customer_pricing.price_per_image}
                  </span>
                ) : detailModel.customer_pricing.video_pricing ? (
                  <span className="font-mono font-bold text-xs text-[#18181B]">
                    {detailModel.customer_pricing.video_pricing}
                  </span>
                ) : detailModel.customer_pricing.input_price_per_1m !== null &&
                  detailModel.customer_pricing.input_price_per_1m !== undefined ? (
                  <>
                    <span className="font-mono font-bold text-sm text-[#18181B] block">
                      ${detailModel.customer_pricing.input_price_per_1m} in / ${detailModel.customer_pricing.output_price_per_1m ?? 0} out ({detailModel.customer_pricing.unit})
                    </span>
                    {detailModel.customer_pricing.long_context_pricing && (
                      <span className="font-mono text-[11px] text-[#52525B] block">
                        &ge; {detailModel.customer_pricing.long_context_pricing.threshold_input_tokens.toLocaleString()} tokens: ${detailModel.customer_pricing.long_context_pricing.input_price_per_1m} in / ${detailModel.customer_pricing.long_context_pricing.output_price_per_1m} out
                      </span>
                    )}
                  </>
                ) : (
                  <span className="font-semibold text-sm text-[#18181B]">
                    Included via compatible token plans
                  </span>
                )}
              </div>
            </div>

            {/* Proportional Context Scale Ruler */}
            {detailModel.context_window && detailModel.context_window > 0 && (() => {
              const pct = Math.min(100, Math.max(8, Math.round((detailModel.context_window / 1048576) * 100)));
              const approxWords = Math.round(detailModel.context_window * 0.75);
              return (
                <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-zinc-200 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-zinc-500 uppercase">Context Scale Ruler</span>
                    <span className="font-bold text-[#6D28D9]">≈ {approxWords.toLocaleString()} words</span>
                  </div>
                  <div className="relative h-3 rounded-full bg-white border border-zinc-300 overflow-hidden">
                    <div
                      className="h-full bg-[#6D28D9] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-zinc-400">
                    <span>0</span>
                    <span>128K</span>
                    <span>200K</span>
                    <span>500K</span>
                    <span>1M+</span>
                  </div>
                </div>
              );
            })()}

            {/* Capabilities */}
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-500 block">
                Supported Capabilities
              </span>
              <div className="flex flex-wrap gap-2">
                {detailModel.capability_badges.map((cap) => (
                  <span
                    key={cap}
                    className="px-3 py-1 rounded-full bg-[#F5F3FF] border border-[#DDD6FE] text-xs font-semibold text-[#6D28D9]"
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </div>

            {/* Supported Billing Architectures */}
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-500 block">
                Compatible Plan Architectures
              </span>
              <div className="flex flex-wrap gap-2">
                {detailModel.supported_plan_types.map((pt) => (
                  <span
                    key={pt}
                    className="px-3 py-1 rounded-xl bg-[#FAF9F7] border border-zinc-200 text-xs font-bold text-[#18181B]"
                  >
                    {PLAN_CATEGORY_LABELS[pt]}
                  </span>
                ))}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-4 border-t border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={closeDetailModal}
                className="ax-pill-secondary px-5 py-2.5 text-sm"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleGoToCompatiblePlans([detailModel.model_id])}
                className="ax-pill-accent px-6 py-2.5 text-sm"
              >
                <span>View Compatible Plans</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModelCatalog;
