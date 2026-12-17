import { EXACT_71_MODELS } from '../data/exact71Models';
import type { PlanCategory } from '../context/PlansContext';

export interface NormalizedModel {
  model_id: string;
  display_name: string;
  provider: string;
  category_key: string;
  description: string;
  context_window: number | null;
  max_output?: number | null;
  capabilities: {
    reasoning: boolean;
    tools: boolean;
    vision: boolean;
    streaming: boolean;
    structured_output: boolean;
  };
  capability_badges: string[];
  supported_plan_types: PlanCategory[];
  customer_pricing: {
    input_price_per_1m?: number | null;
    output_price_per_1m?: number | null;
    long_context_pricing?: {
      threshold_input_tokens: number;
      input_price_per_1m: number;
      output_price_per_1m: number;
    };
    price_per_image?: string;
    video_pricing?: string;
    unit: string;
  };
  availability_status: 'available';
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
  { key: 'glm', name: 'GLM / Zhipu', description: 'Multilingual reasoning and agentic open-weight models.', order: 3 },
  { key: 'gemini', name: 'Google Gemini', description: 'Long-context multimodal models supporting 1M+ token windows.', order: 4 },
  { key: 'grok', name: 'xAI / Grok', description: 'High-speed reasoning and real-time analysis models.', order: 5 },
  { key: 'deepseek', name: 'DeepSeek', description: 'Open-weights reasoning and coding models with strong cost efficiency.', order: 6 },
  { key: 'qwen', name: 'Qwen', description: 'Alibaba Qwen series for coding, math, and multilingual tasks.', order: 7 },
  { key: 'kimi', name: 'Kimi', description: 'Long-context conversational and reasoning models.', order: 8 },
  { key: 'minimax', name: 'MiniMax', description: 'High-throughput general and multimodal models.', order: 9 },
  { key: 'more_models', name: 'More Models', description: 'Additional supported open-weight and ultra-low-cost models.', order: 10 },
  { key: 'embeddings', name: 'Embeddings', description: 'Vector embedding models for semantic search and retrieval.', order: 11 },
  { key: 'image_generation', name: 'Image Generation', description: 'Text-to-image and visual synthesis models.', order: 12 },
  { key: 'video_generation', name: 'Video Generation', description: 'Text-to-video and image-to-video synthesis models.', order: 13 },
];

export const PLAN_CATEGORY_LABELS: Record<PlanCategory, string> = {
  claude_max_rolling: 'Claude Max — Five-Hour Rolling Window',
  openai_max_rolling: 'OpenAI Max — Five-Hour Rolling Window',
  claude_openai_credits: 'API Credit Plans (Claude + OpenAI)',
  openai_tokens: 'OpenAI Token Plans',
  claude_tokens: 'Claude Token Plans',
  local_models_tokens: 'Local Models Token Plans',
};

function canonicalMatchKey(id: string): string {
  return (id || '')
    .toLowerCase()
    .trim()
    .replace(/\./g, '-');
}

export function normalizeModelsFromCatalog(apiItems?: any[]): NormalizedModel[] {
  const apiOverlay = new Map<string, any>();
  if (Array.isArray(apiItems)) {
    for (const item of apiItems) {
      if (item?.id) {
        apiOverlay.set(canonicalMatchKey(String(item.id)), item);
      }
    }
  }

  // Strictly emit ONLY the exact 71 models with zero duplicates
  const seenIds = new Set<string>();
  const result: NormalizedModel[] = [];

  for (const m of EXACT_71_MODELS) {
    const key = m.model_id.toLowerCase();
    if (seenIds.has(key)) continue;
    seenIds.add(key);

    const live = apiOverlay.get(canonicalMatchKey(m.model_id));
    const capsLower = m.capabilities.map((c) => c.toLowerCase());

    const inputPrice =
      typeof live?.input_price_per_1m === 'number' && live.input_price_per_1m >= 0
        ? live.input_price_per_1m
        : m.input_price_per_1m;
    const outputPrice =
      typeof live?.output_price_per_1m === 'number' && live.output_price_per_1m >= 0
        ? live.output_price_per_1m
        : m.output_price_per_1m;
    const contextWindow =
      typeof live?.context_window === 'number' && live.context_window > 0
        ? live.context_window
        : m.context_window;

    result.push({
      model_id: m.model_id,
      display_name: m.display_name,
      provider: m.family,
      category_key: m.category_key,
      description: m.description,
      context_window: contextWindow,
      max_output: m.max_output_tokens ?? null,
      capabilities: {
        reasoning: Boolean(live?.supports_reasoning ?? capsLower.includes('reasoning')),
        tools: Boolean(live?.supports_tools ?? capsLower.includes('tools')),
        vision: Boolean(live?.supports_vision ?? (capsLower.includes('vision') || capsLower.includes('image input'))),
        streaming: Boolean(live?.supports_streaming ?? capsLower.includes('streaming')),
        structured_output: capsLower.includes('tools') || capsLower.includes('responses api') || capsLower.includes('chat'),
      },
      capability_badges: m.capabilities,
      supported_plan_types: m.supported_plan_types,
      customer_pricing: {
        input_price_per_1m: inputPrice,
        output_price_per_1m: outputPrice,
        long_context_pricing: m.long_context_pricing,
        price_per_image: m.price_per_image,
        video_pricing: m.video_pricing,
        unit: 'per 1M tokens',
      },
      availability_status: 'available',
    });
  }

  return result;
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
