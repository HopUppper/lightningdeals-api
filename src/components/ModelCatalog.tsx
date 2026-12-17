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

type SortOption = 'name_asc' | 'name_desc' | 'context_desc' | 'price_asc';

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
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<string>('all');
  const [selectedCapability, setSelectedCapability] = useState<string>('all');
  const [selectedPlanType, setSelectedPlanType] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('name_asc');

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
      // Fallback to verified repertoire already seeded
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  // Support direct link ?model=<modelId>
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

    list.sort((a, b) => {
      if (sortBy === 'name_asc') return a.display_name.localeCompare(b.display_name);
      if (sortBy === 'name_desc') return b.display_name.localeCompare(a.display_name);
      if (sortBy === 'context_desc') return b.context_window - a.context_window;
      if (sortBy === 'price_asc') {
        const pa = a.customer_pricing.input_price_per_1m ?? Number.MAX_SAFE_INTEGER;
        const pb = b.customer_pricing.input_price_per_1m ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      }
      return 0;
    });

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
    setSortBy('name_asc');
  };

  return (
    <div className="space-y-8">
      {/* Search, Filter & Sort Controls */}
      <div className="rounded-2xl border-2 border-[#18181B] bg-white p-4 sm:p-6 shadow-[4px_4px_0_0_#18181B] space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by model name or API model ID (e.g. claude-opus-5.5, gpt-4o)..."
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#FAF9F7] border-2 border-zinc-200 rounded-xl focus:outline-none focus:border-[#6D28D9] text-[#18181B]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#18181B] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sort & Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 border-zinc-200 bg-[#FAF9F7]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="bg-transparent text-xs font-semibold text-[#18181B] focus:outline-none cursor-pointer"
                aria-label="Sort models"
              >
                <option value="name_asc">Sort: Name (A–Z)</option>
                <option value="name_desc">Sort: Name (Z–A)</option>
                <option value="context_desc">Sort: Largest Context</option>
                <option value="price_asc">Sort: Lowest Input Price</option>
              </select>
            </div>

            <button
              type="button"
              onClick={fetchCatalog}
              disabled={loading}
              className="px-3.5 py-2.5 rounded-xl border-2 border-zinc-200 bg-white hover:bg-[#F3F2EF] text-xs font-bold text-[#18181B] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Filter Pills: Provider, Capability, Plan Type */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-zinc-200">
          {/* Provider Filter */}
          <div className="space-y-1">
            <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 block">
              Provider Family
            </label>
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold bg-[#FAF9F7] border border-zinc-200 rounded-xl text-[#18181B] focus:outline-none focus:border-[#6D28D9]"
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
          </div>

          {/* Capability Filter */}
          <div className="space-y-1">
            <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 block">
              Capability
            </label>
            <select
              value={selectedCapability}
              onChange={(e) => setSelectedCapability(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold bg-[#FAF9F7] border border-zinc-200 rounded-xl text-[#18181B] focus:outline-none focus:border-[#6D28D9]"
            >
              <option value="all">All Capabilities</option>
              {CAPABILITY_OPTIONS.map((cap) => (
                <option key={cap.id} value={cap.id}>
                  {cap.label}
                </option>
              ))}
            </select>
          </div>

          {/* Billing / Plan Compatibility Filter */}
          <div className="space-y-1">
            <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 block">
              Supported Plan Type
            </label>
            <select
              value={selectedPlanType}
              onChange={(e) => setSelectedPlanType(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold bg-[#FAF9F7] border border-zinc-200 rounded-xl text-[#18181B] focus:outline-none focus:border-[#6D28D9]"
            >
              <option value="all">All Plan Types</option>
              {BILLING_FILTER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100 text-xs text-[#52525B]">
          <span>
            Showing <strong className="text-[#18181B]">{filteredModels.length}</strong> models across{' '}
            <strong className="text-[#18181B]">{groupedSections.length}</strong> providers
          </span>
          <div className="flex items-center gap-3">
            {(searchQuery || selectedProvider !== 'all' || selectedCapability !== 'all' || selectedPlanType !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-bold text-[#6D28D9] hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
            <button
              type="button"
              onClick={() => toggleAllProviders(false)}
              className="font-semibold hover:text-[#18181B] cursor-pointer"
            >
              Expand all
            </button>
            <button
              type="button"
              onClick={() => toggleAllProviders(true)}
              className="font-semibold hover:text-[#18181B] cursor-pointer"
            >
              Collapse all
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Model Selection Tray (Part 3: Connects /models to /pricing) */}
      {selectedModelIds.length > 0 && (
        <div className="rounded-2xl border-2 border-[#18181B] bg-[#F5F3FF] p-4 sm:p-5 shadow-[4px_4px_0_0_#18181B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
              {selectedModelIds.length} Model{selectedModelIds.length > 1 ? 's' : ''} Selected
            </p>
            <p className="text-xs sm:text-sm font-semibold text-[#18181B]">
              {selectedModelsList.map((m) => m.display_name).join(', ')}
            </p>
            <p className="text-xs text-[#52525B]">
              {commonCompatibleCategories.length > 0
                ? `Compatible with: ${commonCompatibleCategories.map((c) => PLAN_CATEGORY_LABELS[c]).join(' · ')}`
                : 'No single plan category supports all selected models together. Adjust selection on the Pricing Configurator or here.'}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedModelIds([])}
              className="px-3.5 py-2 rounded-full border-2 border-[#18181B] bg-white text-xs font-bold text-[#18181B] cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleGoToCompatiblePlans(selectedModelIds)}
              className="ax-pill-accent px-5 py-2.5 text-xs sm:text-sm"
            >
              <span>View Compatible Plans</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Provider-Wise Expandable Sections */}
      {groupedSections.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#18181B] bg-white p-12 text-center space-y-3 shadow-[4px_4px_0_0_#18181B]">
          <p className="font-display text-xl font-extrabold text-[#18181B]">No matching models found</p>
          <p className="text-sm text-[#52525B]">Try adjusting your search query or clearing active capability/plan filters.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="ax-pill-accent px-5 py-2.5 text-sm"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedSections.map((section) => {
            const isCollapsed = Boolean(collapsedProviders[section.key]);
            const showAll = Boolean(expandedShowAll[section.key]);
            const visibleModels = showAll ? section.models : section.models.slice(0, 6);
            const hasMore = section.models.length > 6;

            return (
              <section
                key={section.key}
                id={`provider-${section.key}`}
                className="rounded-3xl border-2 border-[#18181B] bg-white shadow-[4px_4px_0_0_#18181B] overflow-hidden"
              >
                {/* Provider Section Header */}
                <button
                  type="button"
                  onClick={() => toggleProviderCollapse(section.key)}
                  aria-expanded={!isCollapsed}
                  className="w-full px-5 sm:px-6 py-4 sm:py-5 bg-[#FAF9F7] border-b-2 border-[#18181B]/10 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[#F3F2EF] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white border-2 border-[#18181B] flex items-center justify-center text-[#6D28D9] shrink-0">
                      <Cpu className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#18181B]">
                          {section.name}
                        </h2>
                        <span className="rounded-full bg-white border border-zinc-300 px-2.5 py-0.5 text-[11px] font-mono font-bold text-[#18181B]">
                          {section.models.length} model{section.models.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <p className="text-xs text-[#52525B] truncate mt-0.5">{section.description}</p>
                    </div>
                  </div>
                  <div className="shrink-0 w-8 h-8 rounded-full border border-zinc-300 bg-white flex items-center justify-center text-[#18181B]">
                    {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                  </div>
                </button>

                {/* Provider Models Grid */}
                {!isCollapsed && (
                  <div className="p-5 sm:p-6 space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {visibleModels.map((model) => {
                        const isSelected = selectedModelIds.includes(model.model_id);
                        return (
                          <article
                            key={model.model_id}
                            onClick={() => openDetailModal(model)}
                            className={`rounded-2xl border-2 p-4 sm:p-5 flex flex-col justify-between gap-4 cursor-pointer transition-all hover:-translate-y-0.5 ${
                              isSelected
                                ? 'border-[#6D28D9] bg-[#F5F3FF]/40 shadow-[4px_4px_0_0_#6D28D9]'
                                : 'border-[#18181B]/80 bg-white shadow-[3px_3px_0_0_#18181B] hover:border-[#18181B]'
                            }`}
                          >
                            <div className="space-y-3">
                              {/* Top Row: Name + Checkbox */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h3 className="font-display text-base sm:text-lg font-extrabold text-[#18181B] truncate">
                                    {model.display_name}
                                  </h3>
                                  <p className="text-[11px] font-semibold text-[#52525B]">
                                    {model.provider}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => toggleSelectModel(e, model.model_id)}
                                  title={isSelected ? 'Deselect model' : 'Select model to find compatible plans'}
                                  className="text-[#6D28D9] hover:text-[#5B21B6] p-1 shrink-0 cursor-pointer"
                                  aria-label={`Select ${model.display_name}`}
                                >
                                  {isSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-zinc-400" />}
                                </button>
                              </div>

                              {/* API Model ID + Copy */}
                              <div className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF9F7] border border-zinc-200 px-2.5 py-1.5">
                                <code className="text-[11px] font-mono font-bold text-[#6D28D9] truncate">
                                  {model.model_id}
                                </code>
                                <button
                                  type="button"
                                  onClick={(e) => handleCopyId(e, model.model_id)}
                                  className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-zinc-600 hover:text-[#18181B] cursor-pointer"
                                  aria-label={`Copy ${model.model_id}`}
                                >
                                  {copiedId === model.model_id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                      <span className="text-emerald-700">Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              {/* Context Window */}
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-[#52525B]">Context window</span>
                                <span className="font-mono font-bold text-[#18181B]">
                                  {model.context_window.toLocaleString()} tokens
                                </span>
                              </div>

                              {/* Verified Capabilities */}
                              <div className="flex flex-wrap gap-1.5">
                                {model.capabilities.reasoning && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#F5F3FF] border border-[#DDD6FE] text-[10px] font-semibold text-[#6D28D9]">
                                    Reasoning
                                  </span>
                                )}
                                {model.capabilities.tools && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FAF9F7] border border-zinc-200 text-[10px] font-semibold text-[#18181B]">
                                    Tool calling
                                  </span>
                                )}
                                {model.capabilities.vision && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FAF9F7] border border-zinc-200 text-[10px] font-semibold text-[#18181B]">
                                    Image input
                                  </span>
                                )}
                                {model.capabilities.structured_output && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FAF9F7] border border-zinc-200 text-[10px] font-semibold text-[#18181B]">
                                    Structured output
                                  </span>
                                )}
                                {model.capabilities.streaming && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
                                    Streaming
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Card Footer: Billing Compatibility + Pricing */}
                            <div className="pt-3 border-t-2 border-dashed border-[#18181B]/15 space-y-2.5 text-xs">
                              {model.customer_pricing.input_price_per_1m !== undefined &&
                              model.customer_pricing.output_price_per_1m !== undefined ? (
                                <div className="flex items-center justify-between font-mono text-[11px]">
                                  <span className="text-[#52525B]">Rate ({model.customer_pricing.unit})</span>
                                  <span className="font-bold text-[#18181B]">
                                    ${model.customer_pricing.input_price_per_1m} in · ${model.customer_pricing.output_price_per_1m} out
                                  </span>
                                </div>
                              ) : (
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="text-[#52525B]">Billing</span>
                                  <span className="font-semibold text-[#18181B]">Included in compatible plans</span>
                                </div>
                              )}

                              <div className="flex flex-wrap gap-1">
                                {model.supported_plan_types.map((pt) => (
                                  <span
                                    key={pt}
                                    className="px-2 py-0.5 rounded bg-[#F3F2EF] text-[10px] font-medium text-[#52525B]"
                                  >
                                    {pt === 'claude_max_rolling'
                                      ? '5h Rolling'
                                      : pt === 'claude_openai_credits'
                                      ? 'API Credits'
                                      : pt === 'openai_tokens'
                                      ? 'OpenAI Tokens'
                                      : pt === 'claude_tokens'
                                      ? 'Claude Tokens'
                                      : 'Local Models Tokens'}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    {/* Show All / Show Fewer Toggle */}
                    {hasMore && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedShowAll((prev) => ({ ...prev, [section.key]: !showAll }))
                          }
                          className="w-full py-2.5 rounded-xl border-2 border-[#18181B] bg-[#FAF9F7] hover:bg-[#F3F2EF] text-xs font-bold text-[#18181B] cursor-pointer transition-colors"
                        >
                          {showAll
                            ? `Show fewer models (${section.name})`
                            : `Show all ${section.models.length} models in ${section.name}`}
                        </button>
                      </div>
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
            className="w-full max-w-2xl rounded-3xl border-2 border-[#18181B] bg-white p-6 sm:p-8 shadow-[6px_6px_0_0_#18181B] max-h-[90vh] overflow-y-auto space-y-6"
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
              <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-zinc-200">
                <span className="text-[10px] font-mono uppercase text-zinc-500 block">Context Window</span>
                <span className="font-mono font-bold text-sm text-[#18181B]">
                  {detailModel.context_window.toLocaleString()} tokens
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-zinc-200">
                <span className="text-[10px] font-mono uppercase text-zinc-500 block">Customer-Facing Pricing</span>
                {detailModel.customer_pricing.input_price_per_1m !== undefined &&
                detailModel.customer_pricing.output_price_per_1m !== undefined ? (
                  <span className="font-mono font-bold text-sm text-[#18181B]">
                    ${detailModel.customer_pricing.input_price_per_1m} in / ${detailModel.customer_pricing.output_price_per_1m} out ({detailModel.customer_pricing.unit})
                    {detailModel.customer_pricing.cached_input_price_per_1m !== undefined && (
                      <span className="block text-[11px] text-[#52525B] font-normal">
                        Cached input: ${detailModel.customer_pricing.cached_input_price_per_1m} / 1M
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="font-semibold text-sm text-[#18181B]">
                    Included via compatible token/credit plans
                  </span>
                )}
              </div>
            </div>

            {/* Capabilities */}
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-500 block">
                Supported Capabilities
              </span>
              <div className="flex flex-wrap gap-2">
                {CAPABILITY_OPTIONS.filter((c) => detailModel.capabilities[c.id]).map((c) => (
                  <span
                    key={c.id}
                    className="px-3 py-1 rounded-full bg-[#F5F3FF] border border-[#DDD6FE] text-xs font-semibold text-[#6D28D9]"
                  >
                    {c.label}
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
