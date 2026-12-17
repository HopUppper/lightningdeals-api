import { ALL_SUPPORTED_MODELS, ModelSpec } from '../data/modelsData';
import type { PlanCategory } from '../context/PlansContext';

export interface NormalizedModel {
  model_id: string;
  display_name: string;
  provider: string;
  category_key: string;
  description: string;
  context_window: number;
  max_output?: number;
  capabilities: {
    reasoning: boolean;
    tools: boolean;
    vision: boolean;
    streaming: boolean;
    structured_output: boolean;
  };
  supported_plan_types: PlanCategory[];
  customer_pricing: {
    input_price_per_1m?: number;
    output_price_per_1m?: number;
    cached_input_price_per_1m?: number;
    unit: string;
  };
  availability_status: 'available';
  protocol: string;
  tags: string[];
  is_new?: boolean;
  is_popular?: boolean;
}

export interface ProviderSectionMeta {
  key: string;
  name: string;
  description: string;
  order: number;
}

export const PROVIDER_SECTIONS: ProviderSectionMeta[] = [
  { key: 'anthropic', name: 'Anthropic / Claude', description: 'Frontier reasoning, coding, and agentic models via native Messages API.', order: 1 },
  { key: 'openai', name: 'OpenAI', description: 'GPT and reasoning-series models for general intelligence, code, and structured outputs.', order: 2 },
  { key: 'gemini', name: 'Google Gemini', description: 'Long-context multimodal models supporting up to 1M+ token windows.', order: 3 },
  { key: 'grok', name: 'xAI / Grok', description: 'High-speed reasoning and real-time analysis models.', order: 4 },
  { key: 'deepseek', name: 'DeepSeek', description: 'Open-weights reasoning and coding models with strong cost efficiency.', order: 5 },
  { key: 'glm', name: 'GLM / Zhipu', description: 'Multilingual reasoning and agentic open-weight models.', order: 6 },
  { key: 'qwen', name: 'Qwen', description: 'Alibaba Qwen series for coding, math, and multilingual tasks.', order: 7 },
  { key: 'kimi', name: 'Kimi', description: 'Long-context conversational and reasoning models.', order: 8 },
  { key: 'minimax', name: 'MiniMax', description: 'High-throughput general and multimodal models.', order: 9 },
  { key: 'more_models', name: 'Other Supported Open-Weight & Local Models', description: 'Additional supported open-weight and specialized models.', order: 10 },
  { key: 'embeddings', name: 'Embeddings', description: 'Vector embedding models for semantic search and retrieval.', order: 11 },
  { key: 'image_generation', name: 'Image Generation', description: 'Text-to-image and visual synthesis models.', order: 12 },
  { key: 'video_generation', name: 'Video Generation', description: 'Video synthesis and motion generation models.', order: 13 },
];

export const PLAN_CATEGORY_LABELS: Record<PlanCategory, string> = {
  claude_max_rolling: 'Claude Max — Five-Hour Rolling Window',
  openai_max_rolling: 'OpenAI Max — Five-Hour Rolling Window',
  claude_openai_credits: 'API Credit Plans (Claude + OpenAI)',
  openai_tokens: 'OpenAI Token Plans',
  claude_tokens: 'Claude Token Plans',
  local_models_tokens: 'Local Models Token Plans',
};

export function inferCategoryKey(id: string, familyOrProvider?: string): string {
  const lowerId = (id || '').toLowerCase();
  const lowerFam = (familyOrProvider || '').toLowerCase();

  if (lowerFam.includes('anthropic') || lowerFam === 'claude' || lowerId.startsWith('claude')) return 'anthropic';
  if (lowerFam.includes('openai') || lowerId.startsWith('gpt') || lowerId.startsWith('o1') || lowerId.startsWith('o3') || lowerId.startsWith('o4')) return 'openai';
  if (lowerFam.includes('gemini') || lowerId.startsWith('gemini')) return 'gemini';
  if (lowerFam.includes('grok') || lowerId.startsWith('grok')) return 'grok';
  if (lowerFam.includes('deepseek') || lowerId.startsWith('deepseek')) return 'deepseek';
  if (lowerFam.includes('glm') || lowerFam.includes('zhipu') || lowerId.startsWith('glm')) return 'glm';
  if (lowerFam.includes('qwen') || lowerId.startsWith('qwen')) return 'qwen';
  if (lowerFam.includes('kimi') || lowerId.startsWith('kimi') || lowerId.startsWith('moonshot')) return 'kimi';
  if (lowerFam.includes('minimax') || lowerId.startsWith('minimax')) return 'minimax';
  if (lowerFam.includes('embedding') || lowerId.includes('embed')) return 'embeddings';
  if (lowerFam.includes('image') || lowerId.includes('flux') || lowerId.includes('dall-e') || lowerId.includes('imagen')) return 'image_generation';
  if (lowerFam.includes('video') || lowerId.includes('veo') || lowerId.includes('sora') || lowerId.includes('kling')) return 'video_generation';
  return 'more_models';
}

export function inferSupportedPlanTypes(categoryKey: string): PlanCategory[] {
  if (categoryKey === 'anthropic') {
    return ['claude_max_rolling', 'claude_openai_credits', 'claude_tokens'];
  }
  if (categoryKey === 'openai') {
    return ['claude_openai_credits', 'openai_tokens'];
  }
  return ['local_models_tokens'];
}

export function isClaude3Prohibited(id: string, name?: string): boolean {
  const lower = (id || '').toLowerCase();
  const lowerName = (name || '').toLowerCase();
  return (
    lower.startsWith('claude-3') ||
    lower.includes('claude-3') ||
    lowerName.includes('claude 3') ||
    lowerName.includes('claude-3') ||
    lower.includes('3-5-sonnet') ||
    lower.includes('3-5-haiku') ||
    lower.includes('3-7-sonnet') ||
    lower.includes('3-opus')
  );
}

export function normalizeModelsFromCatalog(apiItems?: any[]): NormalizedModel[] {
  const staticById = new Map<string, ModelSpec>();
  for (const m of ALL_SUPPORTED_MODELS) {
    if (!isClaude3Prohibited(m.modelId, m.displayName)) {
      staticById.set(m.modelId.toLowerCase(), m);
    }
  }

  const mergedMap = new Map<string, NormalizedModel>();

  // 1. Seed from verified static repertoire
  for (const m of ALL_SUPPORTED_MODELS) {
    if (isClaude3Prohibited(m.modelId, m.displayName)) continue;
    const catKey = m.categoryKey || inferCategoryKey(m.modelId, m.family);
    mergedMap.set(m.modelId.toLowerCase(), {
      model_id: m.modelId,
      display_name: m.displayName,
      provider: PROVIDER_SECTIONS.find((p) => p.key === catKey)?.name || m.family,
      category_key: catKey,
      description: m.description,
      context_window: m.contextWindow,
      max_output: m.maxOutput,
      capabilities: {
        reasoning: Boolean(m.supportsReasoning),
        tools: Boolean(m.supportsTools),
        vision: Boolean(m.supportsVision),
        streaming: Boolean(m.supportsStreaming),
        structured_output: Boolean(m.supportsTools || m.protocol === 'openai-compatible' || m.protocol === 'anthropic'),
      },
      supported_plan_types: inferSupportedPlanTypes(catKey),
      customer_pricing: {
        input_price_per_1m: typeof m.inputPrice === 'number' && m.inputPrice > 0 ? m.inputPrice : undefined,
        output_price_per_1m: typeof m.outputPrice === 'number' && m.outputPrice > 0 ? m.outputPrice : undefined,
        cached_input_price_per_1m: typeof m.cachedInputPrice === 'number' && m.cachedInputPrice > 0 ? m.cachedInputPrice : undefined,
        unit: 'per 1M tokens',
      },
      availability_status: 'available',
      protocol: m.protocol,
      tags: m.tags || [],
      is_new: m.isNew,
      is_popular: m.isPopular,
    });
  }

  // 2. Overlay live backend /v1/models records (authoritative prices, context windows, capabilities)
  if (Array.isArray(apiItems) && apiItems.length > 0) {
    for (const item of apiItems) {
      const id = String(item.id || '').trim();
      if (!id || isClaude3Prohibited(id, item.display_name)) continue;
      const key = id.toLowerCase();
      const existing = mergedMap.get(key) || staticById.get(key);
      const catKey = existing && 'category_key' in existing
        ? existing.category_key
        : inferCategoryKey(id, item.family || item.owned_by);

      mergedMap.set(key, {
        model_id: id,
        display_name: item.display_name || (existing && 'display_name' in existing ? existing.display_name : id),
        provider: PROVIDER_SECTIONS.find((p) => p.key === catKey)?.name || item.owned_by || 'Open-Weight',
        category_key: catKey,
        description: item.description || (existing && 'description' in existing ? existing.description : `${item.display_name || id} AI model`),
        context_window: Number(item.context_window) || (existing && 'context_window' in existing ? existing.context_window : 128000),
        max_output: existing && 'max_output' in existing ? existing.max_output : undefined,
        capabilities: {
          reasoning: item.supports_reasoning ?? (existing && 'capabilities' in existing ? existing.capabilities.reasoning : false),
          tools: item.supports_tools ?? (existing && 'capabilities' in existing ? existing.capabilities.tools : true),
          vision: item.supports_vision ?? (existing && 'capabilities' in existing ? existing.capabilities.vision : false),
          streaming: item.supports_streaming ?? (existing && 'capabilities' in existing ? existing.capabilities.streaming : true),
          structured_output: true,
        },
        supported_plan_types: existing && 'supported_plan_types' in existing
          ? existing.supported_plan_types
          : inferSupportedPlanTypes(catKey),
        customer_pricing: {
          input_price_per_1m: typeof item.input_price_per_1m === 'number' && item.input_price_per_1m > 0
            ? item.input_price_per_1m
            : existing && 'customer_pricing' in existing
            ? existing.customer_pricing.input_price_per_1m
            : undefined,
          output_price_per_1m: typeof item.output_price_per_1m === 'number' && item.output_price_per_1m > 0
            ? item.output_price_per_1m
            : existing && 'customer_pricing' in existing
            ? existing.customer_pricing.output_price_per_1m
            : undefined,
          cached_input_price_per_1m: existing && 'customer_pricing' in existing
            ? existing.customer_pricing.cached_input_price_per_1m
            : undefined,
          unit: 'per 1M tokens',
        },
        availability_status: 'available',
        protocol: item.protocol || (existing && 'protocol' in existing ? existing.protocol : 'openai-compatible'),
        tags: existing && 'tags' in existing ? existing.tags : [],
        is_new: existing && 'is_new' in existing ? existing.is_new : false,
        is_popular: existing && 'is_popular' in existing ? existing.is_popular : false,
      });
    }
  }

  return Array.from(mergedMap.values());
}

export function getCompatibleCategoriesForModels(selectedModels: NormalizedModel[]): PlanCategory[] {
  const allCategories: PlanCategory[] = [
    'claude_max_rolling',
    'claude_openai_credits',
    'openai_tokens',
    'claude_tokens',
    'local_models_tokens',
  ];
  if (selectedModels.length === 0) return allCategories;

  return allCategories.filter((cat) =>
    selectedModels.every((m) => m.supported_plan_types.includes(cat))
  );
}

const SELECTED_MODELS_STORAGE_KEY = 'lightning_selected_models';

export function saveSelectedModelsForPricing(modelIds: string[]) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(SELECTED_MODELS_STORAGE_KEY, JSON.stringify(modelIds));
  } catch {}
}

export function loadSelectedModelsForPricing(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(SELECTED_MODELS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function clearSelectedModelsForPricing() {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(SELECTED_MODELS_STORAGE_KEY);
  } catch {}
}
