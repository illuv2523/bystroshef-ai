export type GeminiModelId =
  | 'gemini-3.5-flash-lite'
  | 'gemini-3.6-flash'
  | 'gemini-3.8-flash';

export type ModelSelectionMode = 'auto' | GeminiModelId;

export type ThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';

export interface ModelSpec {
  id: GeminiModelId;
  label: string;
  shortLabel: string;
  tagline: string;
  bestFor: string;
  speedRating: string;
  reasoningRating: string;
  supportedThinkingLevels: readonly ThinkingLevel[];
  defaultThinkingLevel: ThinkingLevel;
  supportsMultimodalImage: boolean;
  maxContextTokens: number;
  maxOutputTokens: number;
  fallbackModel?: GeminiModelId;
}

export const MODEL_REGISTRY: Record<GeminiModelId, ModelSpec> = {
  'gemini-3.5-flash-lite': {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    shortLabel: '3.5 Flash-Lite',
    tagline: 'Мгновенный отклик и экономия квоты',
    bestFor: 'Быстрые вопросы в чат, проверка ключа, простые замены ингредиентов',
    speedRating: 'Молниеносная (< 0.8 с TTFT)',
    reasoningRating: 'Базовая',
    supportedThinkingLevels: ['minimal', 'low', 'medium', 'high'],
    defaultThinkingLevel: 'minimal',
    supportsMultimodalImage: true,
    maxContextTokens: 1_000_000,
    maxOutputTokens: 64_000,
  },
  'gemini-3.6-flash': {
    id: 'gemini-3.6-flash',
    label: 'Gemini 3.6 Flash',
    shortLabel: '3.6 Flash',
    tagline: 'Оптимальный баланс скорости и вкуса',
    bestFor: 'Подбор быстрых рецептов по тексту и фото холодильника, стандартные фильтры',
    speedRating: 'Высокая',
    reasoningRating: 'Сбалансированная',
    supportedThinkingLevels: ['minimal', 'low', 'medium', 'high'],
    defaultThinkingLevel: 'medium',
    supportsMultimodalImage: true,
    maxContextTokens: 1_000_000,
    maxOutputTokens: 64_000,
    fallbackModel: 'gemini-3.5-flash-lite',
  },
  'gemini-3.8-flash': {
    id: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash',
    shortLabel: '3.8 Flash',
    tagline: 'Глубокие рассуждения для сложных диет',
    bestFor: '2+ аллергии или диеты, строгий расчёт КБЖУ, многошаговый подбор и Tool Calling',
    speedRating: 'Средне-высокая',
    reasoningRating: 'Максимальная',
    supportedThinkingLevels: ['low', 'medium', 'high'], // 'minimal' ЗАПРЕЩЁН
    defaultThinkingLevel: 'medium',
    supportsMultimodalImage: true,
    maxContextTokens: 1_000_000,
    maxOutputTokens: 64_000,
    fallbackModel: 'gemini-3.6-flash',
  },
};

export const AVAILABLE_MODELS: readonly GeminiModelId[] = [
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.8-flash',
];

export function isSupportedModelId(id: string): id is GeminiModelId {
  return Object.prototype.hasOwnProperty.call(MODEL_REGISTRY, id);
}

/**
 * Санитизация и нормализация thinking_level:
 * - Для gemini-3.8-flash автоматически повышает 'minimal' -> 'low'.
 * - Если уровень не передан, возвращает defaultThinkingLevel модели.
 */
export function normalizeThinkingLevel(
  modelId: GeminiModelId,
  requested?: ThinkingLevel
): ThinkingLevel {
  const spec = MODEL_REGISTRY[modelId];
  if (!requested) {
    return spec.defaultThinkingLevel;
  }

  if (modelId === 'gemini-3.8-flash' && requested === 'minimal') {
    return 'low';
  }

  if (spec.supportedThinkingLevels.includes(requested)) {
    return requested;
  }

  return spec.defaultThinkingLevel;
}
