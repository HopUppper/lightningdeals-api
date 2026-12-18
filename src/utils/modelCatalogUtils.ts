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

  // Also include any newly discovered live models from backend /v1/models sync
  if (Array.isArray(apiItems)) {
    for (const item of apiItems) {
      const rawId = String(item?.id || '').trim();
      if (!rawId) continue;
      const lowerId = rawId.toLowerCase();
      const lowerName = String(item?.display_name || rawId).toLowerCase();
      if (
        lowerId.startsWith('claude-3') ||
        lowerId.includes('claude-3') ||
        lowerName.includes('claude 3') ||
        lowerName.includes('claude-3') ||
        lowerId.includes('3-5-sonnet') ||
        lowerId.includes('3-5-haiku') ||
        lowerId.includes('3-7-sonnet') ||
        lowerId.includes('3-opus')
      ) {
        continue;
      }

      const matchKey = canonicalMatchKey(rawId);
      const alreadyIncluded = seenIds.has(lowerId) || Array.from(seenIds).some((s) => canonicalMatchKey(s) === matchKey);
      if (alreadyIncluded) continue;
      seenIds.add(lowerId);

      const fam = String(item?.family || item?.provider || '').toLowerCase();
      let categoryKey = 'more';
      let providerLabel = String(item?.provider || 'Other');
      let planTypes: PlanCategory[] = ['local_models_tokens'];

      if (lowerId.includes('embed') || fam.includes('embed')) {
        categoryKey = 'embeddings';
        providerLabel = 'Embeddings';
      } else if (lowerId.includes('video') || lowerId.includes('sora') || lowerId.includes('kling') || lowerId.includes('veo') || fam.includes('video')) {
        categoryKey = 'video';
        providerLabel = 'Video Generation';
      } else if (lowerId.includes('image') || lowerId.includes('flux') || lowerId.includes('seedream') || lowerId.includes('imagen') || fam.includes('image')) {
        categoryKey = 'image';
        providerLabel = 'Image Generation';
      } else if (lowerId.includes('claude') || lowerId.includes('fable') || fam.includes('claude') || fam.includes('anthropic')) {
        categoryKey = 'claude';
        providerLabel = 'Anthropic';
        planTypes = ['claude_max_rolling', 'claude_openai_credits', 'claude_tokens'];
      } else if (lowerId.startsWith('gpt') || /^o[134]/.test(lowerId) || lowerId.includes('codex') || fam.includes('openai')) {
        categoryKey = 'openai';
        providerLabel = 'OpenAI';
        planTypes = ['claude_openai_credits', 'openai_tokens'];
      } else if (lowerId.includes('glm') || fam.includes('zhipu')) {
        categoryKey = 'glm';
        providerLabel = 'Zhipu AI';
      } else if (lowerId.includes('gemini') || fam.includes('google')) {
        categoryKey = 'gemini';
        providerLabel = 'Google';
      } else if (lowerId.includes('grok') || fam.includes('xai')) {
        categoryKey = 'grok';
        providerLabel = 'xAI';
      } else if (lowerId.includes('deepseek')) {
        categoryKey = 'deepseek';
        providerLabel = 'DeepSeek';
      } else if (lowerId.includes('qwen')) {
        categoryKey = 'qwen';
        providerLabel = 'Alibaba';
      } else if (lowerId.includes('kimi')) {
        categoryKey = 'kimi';
        providerLabel = 'Moonshot AI';
      } else if (lowerId.includes('minimax')) {
        categoryKey = 'minimax';
        providerLabel = 'MiniMax';
      }

      const caps: string[] = ['Streaming'];
      if (item?.supports_tools) caps.push('Tools');
      if (item?.supports_reasoning) caps.push('Reasoning');
      if (item?.supports_vision) caps.push('Image Input');

      result.push({
        model_id: rawId,
        display_name: String(item?.display_name || rawId),
        provider: providerLabel,
        category_key: categoryKey,
        description: String(item?.description || `${providerLabel} model available via LightningAPI.`),
        context_window: typeof item?.context_window === 'number' && item.context_window > 0 ? item.context_window : 128000,
        max_output: null,
        capabilities: {
          reasoning: Boolean(item?.supports_reasoning),
          tools: Boolean(item?.supports_tools),
          vision: Boolean(item?.supports_vision),
          streaming: Boolean(item?.supports_streaming ?? true),
          structured_output: Boolean(item?.supports_tools),
        },
        capability_badges: caps,
        supported_plan_types: planTypes,
        customer_pricing: {
          input_price_per_1m: typeof item?.input_price_per_1m === 'number' ? item.input_price_per_1m : null,
          output_price_per_1m: typeof item?.output_price_per_1m === 'number' ? item.output_price_per_1m : null,
          unit: 'per 1M tokens',
        },
        availability_status: 'available',
      });
    }
  }

  return sortModelsByLatest(result);
}

export function getModelRecencyScore(m: NormalizedModel): number {
  const id = m.model_id.toLowerCase();
  const name = m.display_name.toLowerCase();
  const text = `${id} ${name}`;

  // Extract highest semantic version like 6.1, 5.6, 5.5, 4.7, 4.6, 4.5, 4, 3.8
  let verScore = 0;
  const verMatch = text.match(/(?:^|[-_\sv])(\d{1,2})[._-](\d{1,2})(?=$|[-_\s])/);
  if (verMatch) {
    verScore = parseInt(verMatch[1], 10) * 100 + parseInt(verMatch[2], 10);
  } else {
    const majorMatch = text.match(/(?:^|[-_\svo])(\d{1,2})(?=$|[-_\s])/);
    if (majorMatch) {
      verScore = parseInt(majorMatch[1], 10) * 100;
    }
  }

  // Tier priority within the same version (flagships on top)
  let tierScore = 0;
  if (text.includes('opus')) tierScore += 40;
  else if (text.includes('sonnet')) tierScore += 30;
  else if (text.includes('fable')) tierScore += 20;
  else if (text.includes('haiku')) tierScore += 10;
  else if (text.includes('pro') || text.includes('max') || text.includes('ultra')) tierScore += 30;
  else if (text.includes('thinking') || text.includes('r1')) tierScore += 25;
  else if (text.includes('mini') || text.includes('flash') || text.includes('nano') || text.includes('lite')) tierScore -= 5;

  return verScore * 100 + tierScore;
}

export function sortModelsByLatest(models: NormalizedModel[]): NormalizedModel[] {
  return [...models].sort((a, b) => {
    const diff = getModelRecencyScore(b) - getModelRecencyScore(a);
    if (diff !== 0) return diff;
    return a.display_name.localeCompare(b.display_name);
  });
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
