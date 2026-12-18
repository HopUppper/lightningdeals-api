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
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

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
      {/* Compact Sticky Filter Toolbar */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-2.5">
          {/* Search */}
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search model name or API ID (e.g. claude-opus-5-5, gpt-4o, deepseek)..."
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-[#FAF9F7] border border-zinc-200 rounded-xl focus:outline-none focus:border-[#6D28D9] text-[#18181B]"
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

          {/* Compact Inline Selects + View Toggle */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={selectedCapability}
              onChange={(e) => setSelectedCapability(e.target.value)}
              aria-label="Filter by capability"
              className="px-3 py-2 text-xs font-medium bg-[#FAF9F7] border border-zinc-200 rounded-xl text-[#18181B] focus:outline-none focus:border-[#6D28D9] cursor-pointer"
            >
              <option value="all">All Capabilities</option>
              {CAPABILITY_OPTIONS.map((cap) => (
                <option key={cap.id} value={cap.id}>{cap.label}</option>
              ))}
            </select>

            <select
              value={selectedPlanType}
              onChange={(e) => setSelectedPlanType(e.target.value)}
              aria-label="Filter by plan type"
              className="px-3 py-2 text-xs font-medium bg-[#FAF9F7] border border-zinc-200 rounded-xl text-[#18181B] focus:outline-none focus:border-[#6D28D9] cursor-pointer"
            >
              <option value="all">All Plans</option>
              {BILLING_FILTER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>

            <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-zinc-200 bg-[#FAF9F7]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="bg-transparent text-xs font-medium text-[#18181B] focus:outline-none cursor-pointer"
                aria-label="Sort models"
              >
                <option value="default">Catalog Order</option>
                <option value="name_asc">Name (A–Z)</option>
                <option value="name_desc">Name (Z–A)</option>
                <option value="context_desc">Largest Context</option>
                <option value="price_asc">Lowest Price</option>
              </select>
            </div>

            {/* Grid / Table View Toggle */}
            <div className="inline-flex rounded-xl border border-zinc-200 bg-[#FAF9F7] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="Grid View"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-white text-[#6D28D9] shadow-2xs' : 'text-zinc-500 hover:text-[#18181B]'}`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title="Compact Table View"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${viewMode === 'table' ? 'bg-white text-[#6D28D9] shadow-2xs' : 'text-zinc-500 hover:text-[#18181B]'}`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={fetchCatalog}
              disabled={loading}
              title="Refresh live model catalog"
              className="p-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-[#18181B] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Single-Row Scrollable Provider Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedProvider('all')}
            className={`px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedProvider === 'all'
                ? 'bg-[#18181B] text-white border-[#18181B]'
                : 'bg-[#FAF9F7] text-[#52525B] border-zinc-200 hover:border-zinc-400 hover:text-[#18181B]'
            }`}
          >
            All ({models.length})
          </button>
          {PROVIDER_SECTIONS.map((sec) => {
            const count = models.filter((m) => m.category_key === sec.key).length;
            if (count === 0) return null;
            const active = selectedProvider === sec.key;
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => setSelectedProvider(active ? 'all' : sec.key)}
                className={`px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                    : 'bg-[#FAF9F7] text-[#52525B] border-zinc-200 hover:border-zinc-400 hover:text-[#18181B]'
                }`}
              >
                {sec.name} ({count})
              </button>
            );
          })}
        </div>

        {/* Summary & Quick Presets */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100 text-[11px] text-[#52525B]">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              <strong className="text-[#18181B]">{filteredModels.length}</strong> models ·{' '}
              <strong className="text-[#18181B]">{groupedSections.length}</strong> {groupedSections.length === 1 ? 'category' : 'categories'}
            </span>
            <span className="text-zinc-300 hidden sm:inline">|</span>
            <button
              type="button"
              onClick={() => setSelectedCapability(selectedCapability === 'tools' ? 'all' : 'tools')}
              className={`px-2 py-0.5 rounded-full border cursor-pointer transition-colors ${selectedCapability === 'tools' ? 'bg-violet-50 border-violet-300 text-[#6D28D9] font-semibold' : 'border-zinc-200 hover:border-zinc-300'}`}
            >
              Coding &amp; Tools
            </button>
            <button
              type="button"
              onClick={() => setSelectedCapability(selectedCapability === 'reasoning' ? 'all' : 'reasoning')}
              className={`px-2 py-0.5 rounded-full border cursor-pointer transition-colors ${selectedCapability === 'reasoning' ? 'bg-violet-50 border-violet-300 text-[#6D28D9] font-semibold' : 'border-zinc-200 hover:border-zinc-300'}`}
            >
              Reasoning
            </button>
            <button
              type="button"
              onClick={() => setSortBy(sortBy === 'context_desc' ? 'default' : 'context_desc')}
              className={`px-2 py-0.5 rounded-full border cursor-pointer transition-colors ${sortBy === 'context_desc' ? 'bg-violet-50 border-violet-300 text-[#6D28D9] font-semibold' : 'border-zinc-200 hover:border-zinc-300'}`}
            >
              Largest Context
            </button>
          </div>
          <div className="flex items-center gap-3">
            {(searchQuery || selectedProvider !== 'all' || selectedCapability !== 'all' || selectedPlanType !== 'all' || sortBy !== 'default') && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-[#6D28D9] hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
            {viewMode === 'grid' && (
              <>
                <button type="button" onClick={() => toggleAllProviders(false)} className="hover:text-[#18181B] cursor-pointer">
                  Expand all
                </button>
                <button type="button" onClick={() => toggleAllProviders(true)} className="hover:text-[#18181B] cursor-pointer">
                  Collapse all
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Multi-Model Selection Tray */}
      {selectedModelIds.length > 0 && (
        <div className="rounded-2xl border border-violet-300 bg-[#F5F3FF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-0.5">
            <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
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
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedModelIds([])}
              className="px-3.5 py-2 rounded-xl border border-zinc-300 bg-white text-xs font-semibold text-[#18181B] cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleGoToCompatiblePlans(selectedModelIds)}
              className="px-4 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>View Compatible Plans</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Empty State or Models View */}
      {groupedSections.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center space-y-3">
          <p className="font-display text-lg font-bold text-[#18181B]">No matching models found</p>
          <p className="text-xs sm:text-sm text-[#52525B]">Try adjusting your search query or clearing active filters.</p>
          <button type="button" onClick={resetFilters} className="px-4 py-2 rounded-xl bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer">
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF9F7] border-b border-zinc-200 text-[11px] font-mono uppercase text-zinc-500">
                <tr>
                  <th className="py-3 px-4 w-8"></th>
                  <th className="py-3 px-4">Model</th>
                  <th className="py-3 px-4">API Model ID</th>
                  <th className="py-3 px-4">Context</th>
                  <th className="py-3 px-4">Input / Output (1M)</th>
                  <th className="py-3 px-4">Plans</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredModels.map((model) => {
                  const isSelected = selectedModelIds.includes(model.model_id);
                  const inRate = formatRate(model.customer_pricing.input_price_per_1m);
                  const outRate = formatRate(model.customer_pricing.output_price_per_1m);
                  return (
                    <tr
                      key={model.model_id}
                      onClick={() => openDetailModal(model)}
                      className={`cursor-pointer transition-colors ${isSelected ? 'bg-violet-50/50' : 'hover:bg-[#FAF9F7]'}`}
                    >
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={(e) => toggleSelectModel(e, model.model_id)}
                          className="text-[#6D28D9] cursor-pointer"
                          aria-label={`Select ${model.display_name}`}
                        >
                          {isSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-zinc-400" />}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#18181B]">{model.display_name}</div>
                        <div className="text-[11px] text-zinc-500">{model.provider}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF9F7] border border-zinc-200 px-2 py-1">
                          <code className="font-mono text-[11px] font-semibold text-[#6D28D9]">{model.model_id}</code>
                          <button
                            type="button"
                            onClick={(e) => handleCopyId(e, model.model_id)}
                            className="text-zinc-500 hover:text-[#18181B] cursor-pointer"
                            aria-label={`Copy ${model.model_id}`}
                          >
                            {copiedId === model.model_id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-[#18181B]">{formatContext(model.context_window)}</td>
                      <td className="py-3 px-4 font-mono text-[#18181B]">
                        {model.customer_pricing.price_per_image
                          ? model.customer_pricing.price_per_image
                          : model.customer_pricing.video_pricing
                          ? model.customer_pricing.video_pricing
                          : inRate && outRate
                          ? `${inRate} / ${outRate}`
                          : 'Plan-based'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {model.supported_plan_types.slice(0, 2).map((pt) => (
                            <span key={pt} className="px-2 py-0.5 rounded bg-zinc-100 text-[10px] font-medium text-zinc-600">
                              {pt === 'claude_max_rolling' ? '5h Rolling' : pt === 'claude_openai_credits' ? 'Credits' : pt === 'openai_tokens' ? 'OpenAI Tok' : pt === 'claude_tokens' ? 'Claude Tok' : 'Local Tok'}
                            </span>
                          ))}
                          {model.supported_plan_types.length > 2 && (
                            <span className="text-[10px] text-zinc-400 font-mono">+{model.supported_plan_types.length - 2}</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedSections.map((section) => {
            const isCollapsed = Boolean(collapsedProviders[section.key]);
            const showAll = Boolean(expandedShowAll[section.key]);
            const visibleModels = showAll ? section.models : section.models.slice(0, 6);
            const hasMore = section.models.length > 6;

            return (
              <section
                key={section.key}
                id={`provider-${section.key}`}
                className="space-y-4"
              >
                {/* Clean Editorial Provider Header */}
                <button
                  type="button"
                  onClick={() => toggleProviderCollapse(section.key)}
                  aria-expanded={!isCollapsed}
                  className="w-full pb-3 border-b border-zinc-200 flex items-center justify-between gap-4 text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-white border border-zinc-200 flex items-center justify-center text-[#6D28D9] shrink-0">
                      <Cpu className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg sm:text-xl font-bold text-[#18181B] group-hover:text-[#6D28D9] transition-colors">
                          {section.name}
                        </h2>
                        <span className="rounded-full bg-white border border-zinc-200 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-zinc-600">
                          {section.models.length}
                        </span>
                      </div>
                      <p className="text-xs text-[#52525B] truncate">{section.description}</p>
                    </div>
                  </div>
                  <div className="shrink-0 w-7 h-7 rounded-full border border-zinc-200 bg-white flex items-center justify-center text-zinc-600 group-hover:border-zinc-400">
                    {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                  </div>
                </button>

                {/* Models Grid */}
                {!isCollapsed && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {visibleModels.map((model) => {
                        const isSelected = selectedModelIds.includes(model.model_id);
                        const inRate = formatRate(model.customer_pricing.input_price_per_1m);
                        const outRate = formatRate(model.customer_pricing.output_price_per_1m);
                        const visibleCaps = model.capability_badges.slice(0, 4);
                        const extraCaps = model.capability_badges.length - visibleCaps.length;

                        return (
                          <article
                            key={model.model_id}
                            onClick={() => openDetailModal(model)}
                            className={`rounded-xl border p-4 flex flex-col justify-between gap-3.5 cursor-pointer transition-all hover:shadow-md ${
                              isSelected
                                ? 'border-2 border-[#6D28D9] bg-[#F5F3FF]/40'
                                : 'border-zinc-200 bg-white hover:border-[#6D28D9]/50'
                            }`}
                          >
                            <div className="space-y-3">
                              {/* Top Row */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h3 className="font-display text-base sm:text-lg font-extrabold text-[#18181B] truncate">
                                    {model.display_name}
                                  </h3>
                                  <p className="text-[11px] font-medium text-[#52525B]">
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

                              {/* Description */}
                              <p className="text-xs text-[#52525B] line-clamp-2 leading-relaxed min-h-[2.25rem]">
                                {model.description}
                              </p>

                              {/* Metrics Strip */}
                              {model.customer_pricing.price_per_image ? (
                                <div className="rounded-xl bg-[#FAF9F7] border border-zinc-200 px-3 py-2 flex items-center justify-between text-xs">
                                  <span className="text-[#52525B]">Image rate</span>
                                  <span className="font-mono font-bold text-[#18181B]">{model.customer_pricing.price_per_image}</span>
                                </div>
                              ) : model.customer_pricing.video_pricing ? (
                                <div className="rounded-xl bg-[#FAF9F7] border border-zinc-200 px-3 py-2 text-[11px]">
                                  <span className="text-[#52525B] block">Video rate</span>
                                  <span className="font-mono font-bold text-[#18181B]">{model.customer_pricing.video_pricing}</span>
                                </div>
                              ) : (
                                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#FAF9F7] border border-zinc-200 p-2.5 text-center">
                                  <div>
                                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">Context</span>
                                    <span className="font-mono text-xs font-bold text-[#18181B]">{formatContext(model.context_window)}</span>
                                  </div>
                                  <div className="border-x border-zinc-200">
                                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">In / 1M</span>
                                    <span className="font-mono text-xs font-bold text-[#18181B]">{inRate ?? 'Plan'}</span>
                                  </div>
                                  <div>
                                    <span className="text-[10px] font-mono uppercase text-zinc-500 block">Out / 1M</span>
                                    <span className="font-mono text-xs font-bold text-[#18181B]">{outRate ?? 'Plan'}</span>
                                  </div>
                                </div>
                              )}

                              {/* Capability Badges */}
                              <div className="flex flex-wrap gap-1.5">
                                {visibleCaps.map((cap) => (
                                  <span
                                    key={cap}
                                    className="px-2 py-0.5 rounded-full bg-[#FAF9F7] border border-zinc-200 text-[10px] font-semibold text-[#18181B]"
                                  >
                                    {cap}
                                  </span>
                                ))}
                                {extraCaps > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#F5F3FF] border border-[#DDD6FE] text-[10px] font-bold text-[#6D28D9]">
                                    +{extraCaps} more
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Card Footer: Plan Compatibility */}
                            <div className="pt-3 border-t border-dashed border-zinc-200 flex flex-wrap gap-1">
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
                          </article>
                        );
                      })}
                    </div>

                    {hasMore && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedShowAll((prev) => ({ ...prev, [section.key]: !showAll }))
                          }
                          className="w-full py-2.5 rounded-xl border border-zinc-300 bg-[#FAF9F7] hover:bg-[#F3F2EF] text-xs font-bold text-[#18181B] cursor-pointer transition-colors"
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
