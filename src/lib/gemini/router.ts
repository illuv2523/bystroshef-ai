import {
  GeminiModelId,
  MODEL_REGISTRY,
  ModelSelectionMode,
  ThinkingLevel,
  normalizeThinkingLevel,
} from './models';
import type { AgentStreamRequest, GenerateRecipesRequest } from './schemas';

export interface RouteDecision {
  model: GeminiModelId;
  thinkingLevel: ThinkingLevel;
  reason: string;
}

const COMPLEX_COOKING_KEYWORDS =
  /(кбжу|калори|бжу|аллерг|непереносим|целиаки|лактоз|глютен|диабет|меню на|план питан|рацион|строг|диагностик)/i;

const DEEP_REASONING_KEYWORDS = /(подробно|детально|пошаговый расчёт|точный расчёт|меню на неделю)/i;

export function routeForRecipeGeneration(req: GenerateRecipesRequest): RouteDecision {
  if (req.modelMode !== 'auto') {
    return {
      model: req.modelMode,
      thinkingLevel: normalizeThinkingLevel(req.modelMode, req.thinkingLevel),
      reason: 'manual_selection',
    };
  }

  const constraintCount = req.dietTags.length + req.allergies.length;
  if (constraintCount >= 2 || req.allergies.length > 0) {
    const desiredLevel: ThinkingLevel = req.thinkingLevel === 'high' ? 'high' : 'medium';
    return {
      model: 'gemini-3.8-flash',
      thinkingLevel: normalizeThinkingLevel('gemini-3.8-flash', desiredLevel),
      reason: 'auto_complex_diet_or_allergy',
    };
  }

  return {
    model: 'gemini-3.6-flash',
    thinkingLevel: normalizeThinkingLevel('gemini-3.6-flash', req.thinkingLevel ?? 'medium'),
    reason: 'auto_standard_recipe_generation',
  };
}

export function routeForAgentChat(req: AgentStreamRequest): RouteDecision {
  if (req.modelMode !== 'auto') {
    return {
      model: req.modelMode,
      thinkingLevel: normalizeThinkingLevel(req.modelMode, req.thinkingLevel),
      reason: 'manual_selection',
    };
  }

  const lastMessage = req.messages[req.messages.length - 1];
  const text = lastMessage?.text?.trim() ?? '';
  const hasImage = Boolean(lastMessage?.image) || req.messages.some((m) => Boolean(m.image));
  const activeFilters = req.activeContext?.currentFilters;
  const filterConstraintsCount =
    (activeFilters?.dietTags?.length ?? 0) + (activeFilters?.allergies?.length ?? 0);
  const hasActiveRecipe = Boolean(
    req.activeContext?.activeRecipeId || req.activeContext?.activeRecipeSnapshot
  );

  // Сложные случаи -> Gemini 3.8 Flash
  if (
    filterConstraintsCount >= 2 ||
    (activeFilters?.allergies?.length ?? 0) > 0 ||
    COMPLEX_COOKING_KEYWORDS.test(text) ||
    req.messages.length >= 8
  ) {
    const level: ThinkingLevel =
      req.thinkingLevel === 'high' || DEEP_REASONING_KEYWORDS.test(text) ? 'high' : 'medium';
    return {
      model: 'gemini-3.8-flash',
      thinkingLevel: normalizeThinkingLevel('gemini-3.8-flash', level),
      reason: 'auto_complex_reasoning_or_safety',
    };
  }

  // Простой FAQ / короткий запрос -> Gemini 3.5 Flash-Lite
  if (text.length < 120 && !hasImage && !hasActiveRecipe && filterConstraintsCount === 0) {
    return {
      model: 'gemini-3.5-flash-lite',
      thinkingLevel: normalizeThinkingLevel('gemini-3.5-flash-lite', req.thinkingLevel ?? 'minimal'),
      reason: 'auto_fast_faq',
    };
  }

  // Стандартный запрос с фото или активным рецептом -> Gemini 3.6 Flash
  return {
    model: 'gemini-3.6-flash',
    thinkingLevel: normalizeThinkingLevel('gemini-3.6-flash', req.thinkingLevel ?? 'medium'),
    reason: 'auto_balanced_cooking_assistant',
  };
}

export function resolveFallbackModel(currentModel: GeminiModelId): GeminiModelId | null {
  return MODEL_REGISTRY[currentModel].fallbackModel ?? null;
}

export function getFirstByteTimeoutMs(): number {
  const parsed = Number(process.env.GEMINI_FIRST_BYTE_TIMEOUT_MS || 15000);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 15000;
}

export function getTotalStreamTimeoutMs(): number {
  const parsed = Number(process.env.GEMINI_TOTAL_STREAM_TIMEOUT_MS || 60000);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 60000;
}

export function getDisplayModelLabel(mode: ModelSelectionMode): string {
  if (mode === 'auto') return 'Авто-роутер';
  return MODEL_REGISTRY[mode].shortLabel;
}
