import { describe, expect, it } from 'vitest';
import {
  AVAILABLE_MODELS,
  MODEL_REGISTRY,
  isSupportedModelId,
  normalizeThinkingLevel,
} from '@/lib/gemini/models';
import { routeForAgentChat, routeForRecipeGeneration } from '@/lib/gemini/router';

describe('MODEL_REGISTRY & Thinking Level invariants', () => {
  it('полностью исключает устаревший идентификатор gemini-3.5-flash', () => {
    expect(Object.keys(MODEL_REGISTRY)).not.toContain('gemini-3.5-flash');
    expect(AVAILABLE_MODELS).not.toContain('gemini-3.5-flash');
    expect(isSupportedModelId('gemini-3.5-flash')).toBe(false);
    expect(isSupportedModelId('gemini-3.5-flash-lite')).toBe(true);
    expect(isSupportedModelId('gemini-3.6-flash')).toBe(true);
    expect(isSupportedModelId('gemini-3.8-flash')).toBe(true);
  });

  it('автоматически повышает thinking_level minimal -> low для gemini-3.8-flash', () => {
    expect(MODEL_REGISTRY['gemini-3.8-flash'].supportedThinkingLevels).not.toContain('minimal');
    expect(normalizeThinkingLevel('gemini-3.8-flash', 'minimal')).toBe('low');
    expect(normalizeThinkingLevel('gemini-3.8-flash', 'low')).toBe('low');
    expect(normalizeThinkingLevel('gemini-3.8-flash', 'medium')).toBe('medium');
    expect(normalizeThinkingLevel('gemini-3.8-flash', 'high')).toBe('high');
    expect(normalizeThinkingLevel('gemini-3.8-flash', undefined)).toBe('medium');
  });

  it('поддерживает minimal для 3.5 Flash-Lite и 3.6 Flash', () => {
    expect(normalizeThinkingLevel('gemini-3.5-flash-lite', 'minimal')).toBe('minimal');
    expect(normalizeThinkingLevel('gemini-3.5-flash-lite', undefined)).toBe('minimal');
    expect(normalizeThinkingLevel('gemini-3.6-flash', 'minimal')).toBe('minimal');
    expect(normalizeThinkingLevel('gemini-3.6-flash', undefined)).toBe('medium');
  });

  it('авто-роутер выбирает 3.5 Lite для короткого FAQ, 3.6 для стандартного рецепта и 3.8 для 2+ ограничений/аллергий', () => {
    const faqRoute = routeForAgentChat({
      messages: [{ role: 'user', text: 'Где взять AQ. ключ?' }],
      modelMode: 'auto',
    });
    expect(faqRoute.model).toBe('gemini-3.5-flash-lite');
    expect(faqRoute.thinkingLevel).toBe('minimal');

    const standardRecipeRoute = routeForRecipeGeneration({
      ingredients: ['яйца', 'сыр'],
      maxTimeMinutes: 15,
      servings: 2,
      equipment: ['pan'],
      dietTags: [],
      allergies: [],
      modelMode: 'auto',
    });
    expect(standardRecipeRoute.model).toBe('gemini-3.6-flash');
    expect(standardRecipeRoute.thinkingLevel).toBe('medium');

    const complexRecipeRoute = routeForRecipeGeneration({
      ingredients: ['курица', 'брокколи'],
      maxTimeMinutes: 20,
      servings: 2,
      equipment: ['pan'],
      dietTags: ['gluten_free', 'lactose_free'],
      allergies: ['орехи'],
      modelMode: 'auto',
    });
    expect(complexRecipeRoute.model).toBe('gemini-3.8-flash');
    expect(complexRecipeRoute.thinkingLevel).toBe('medium');
  });
});
