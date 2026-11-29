import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setGeminiClientFactoryForTests } from '@/lib/gemini/client';
import { resetRateLimiterForTests } from '@/lib/security/rateLimit';
import { POST as verifyKeyPost } from '@/app/api/key/verify/route';
import { POST as generateRecipesPost } from '@/app/api/recipes/generate/route';
import { POST as agentStreamPost } from '@/app/api/agent/stream/route';

const TEST_AQ_KEY = 'AQ.MockUnitTestKey_1234567890abcdef';

async function readSseEvents(response: Response): Promise<Array<{ event: string; data: Record<string, unknown> }>> {
  const text = await response.text();
  const blocks = text.split('\n\n').filter((b) => b.trim().length > 0);
  return blocks.map((block) => {
    const lines = block.split('\n');
    let event = 'message';
    let rawData = '{}';
    for (const line of lines) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      if (line.startsWith('data:')) rawData = line.slice(5).trim();
    }
    return { event, data: JSON.parse(rawData) as Record<string, unknown> };
  });
}

describe('Integration & Contract tests (Mock Gemini Interactions API)', () => {
  beforeEach(() => {
    resetRateLimiterForTests();
  });

  afterEach(() => {
    setGeminiClientFactoryForTests(null);
    vi.restoreAllMocks();
  });

  it('POST /api/key/verify отклоняет AIza* без вызова Gemini SDK', async () => {
    const spyCreate = vi.fn();
    setGeminiClientFactoryForTests(() => ({
      interactions: { create: spyCreate },
    }));

    const req = new Request('http://localhost:3000/api/key/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Gemini-Key': 'AIzaSyTest1234567890abcdef',
      },
      body: '{}',
    });

    const res = await verifyKeyPost(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe('LEGACY_AIZA_KEY_UNSUPPORTED');
    expect(spyCreate).not.toHaveBeenCalled();
  });

  it('POST /api/key/verify валидирует AQ. через gemini-3.5-flash-lite без устаревших параметров', async () => {
    const capturedPayloads: Record<string, unknown>[] = [];
    setGeminiClientFactoryForTests(() => ({
      interactions: {
        create: async (params) => {
          capturedPayloads.push(params);
          return { id: 'int_1', status: 'completed', output_text: 'pong' };
        },
      },
    }));

    const req = new Request('http://localhost:3000/api/key/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Gemini-Key': TEST_AQ_KEY,
      },
      body: '{}',
    });

    const res = await verifyKeyPost(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.valid).toBe(true);
    expect(body.keyFormat).toBe('AQ');
    expect(body.availableModels).toEqual([
      'gemini-3.5-flash-lite',
      'gemini-3.6-flash',
      'gemini-3.8-flash',
    ]);
    expect(capturedPayloads[0].model).toBe('gemini-3.5-flash-lite');
    expect(capturedPayloads[0].generation_config).not.toHaveProperty('temperature');
    expect(capturedPayloads[0].generation_config).not.toHaveProperty('top_p');
    expect(capturedPayloads[0].generation_config).not.toHaveProperty('top_k');
  });

  it('POST /api/recipes/generate выполняет fallback 3.8 -> 3.6 при 503 и валидирует JSON-схему рецепта', async () => {
    const calls: string[] = [];
    const sampleModelJson = JSON.stringify({
      detectedIngredientsFromPhoto: [],
      recipes: [
        {
          id: 'rcp_test_01',
          title: 'Яичница с томатами за 10 минут',
          summary: 'Быстрое блюдо на сковороде без глютена и лактозы.',
          totalTimeMinutes: 10,
          prepTimeMinutes: 3,
          cookTimeMinutes: 7,
          difficulty: 'Очень легко',
          servings: 2,
          caloriesPerServing: 290,
          dietTags: ['gluten_free', 'lactose_free'],
          allergensWarning: ['Яйца'],
          ingredients: [
            { name: 'Яйца', amount: '4 шт.', inUserPantry: true },
            { name: 'Помидоры', amount: '2 шт.', inUserPantry: true },
          ],
          steps: [
            { stepNumber: 1, instruction: 'Обжарьте томаты 3 минуты.', timerSeconds: 180 },
            { stepNumber: 2, instruction: 'Добавьте яйца и готовьте 5 минут.', timerSeconds: 300 },
          ],
          quickTip: 'Добавьте зелень в самом конце.',
        },
      ],
    });

    setGeminiClientFactoryForTests(() => ({
      interactions: {
        create: async (params) => {
          const model = String(params.model);
          calls.push(model);
          if (model === 'gemini-3.8-flash') {
            const err = new Error('Service Unavailable') as Error & { status?: number };
            err.status = 503;
            throw err;
          }
          return {
            id: 'int_rcp_1',
            status: 'completed',
            output_text: sampleModelJson,
            usage: { total_input_tokens: 520, total_output_tokens: 680 },
          };
        },
      },
    }));

    const req = new Request('http://localhost:3000/api/recipes/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Gemini-Key': TEST_AQ_KEY,
      },
      body: JSON.stringify({
        ingredients: ['яйца', 'помидоры'],
        maxTimeMinutes: 15,
        servings: 2,
        dietTags: ['gluten_free', 'lactose_free'],
        allergies: [],
        modelMode: 'auto', // 2 диеты -> стартует с gemini-3.8-flash -> 503 -> fallback 3.6
      }),
    });

    const res = await generateRecipesPost(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(calls).toEqual(['gemini-3.8-flash', 'gemini-3.6-flash']);
    expect(body.meta.resolvedModel).toBe('gemini-3.6-flash');
    expect(body.meta.fallbackApplied).toBe(true);
    expect(body.recipes).toHaveLength(1);
    expect(body.recipes[0].title).toContain('Яичница');
  });

  it('POST /api/recipes/generate НЕ делает ретрай при HTTP 429 (сохраняет квоту)', async () => {
    const spy = vi.fn(async () => {
      const err = new Error('RESOURCE_EXHAUSTED quota exceeded') as Error & { status?: number };
      err.status = 429;
      throw err;
    });

    setGeminiClientFactoryForTests(() => ({
      interactions: { create: spy },
    }));

    const req = new Request('http://localhost:3000/api/recipes/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Gemini-Key': TEST_AQ_KEY,
      },
      body: JSON.stringify({
        ingredients: ['яйца'],
        modelMode: 'gemini-3.8-flash',
      }),
    });

    const res = await generateRecipesPost(req);
    expect(res.status).toBe(429);
    const body = await res.json();
    expect(body.error.code).toBe('GEMINI_QUOTA_EXCEEDED');
    expect(body.error.suggestedModel).toBe('gemini-3.5-flash-lite');
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('POST /api/agent/stream корректно стримит SSE (meta -> delta -> tool_call -> usage -> done) и fallback 3.8 -> 3.6', async () => {
    const modelsTried: string[] = [];

    setGeminiClientFactoryForTests(() => ({
      interactions: {
        create: async (params) => {
          const model = String(params.model);
          modelsTried.push(model);

          if (model === 'gemini-3.8-flash') {
            const err = new Error('Overloaded') as Error & { status?: number };
            err.status = 503;
            throw err;
          }

          async function* mockStream() {
            yield {
              event_type: 'step.delta',
              index: 0,
              delta: { type: 'text', text: 'Вы можете заменить сыр ' },
            };
            yield {
              event_type: 'step.delta',
              index: 0,
              delta: { type: 'text', text: 'на брынзу 1:1.' },
            };
            yield {
              event_type: 'step.start',
              index: 1,
              step: {
                type: 'function_call',
                id: 'tc_sub_1',
                name: 'substitute_ingredient',
                arguments: {
                  recipeId: 'rcp_shakshuka_fast_01',
                  originalIngredient: 'Сыр твёрдый',
                  replacement: 'Брынза',
                  ratioNote: '1:1, добавьте в конце',
                },
              },
            };
            yield {
              event_type: 'step.stop',
              index: 1,
            };
            yield {
              event_type: 'interaction.completed',
              interaction: {
                id: 'int_stream_1',
                status: 'completed',
                usage: { total_input_tokens: 310, total_output_tokens: 95 },
              },
            };
          }

          return mockStream();
        },
      },
    }));

    const req = new Request('http://localhost:3000/api/agent/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Gemini-Key': TEST_AQ_KEY,
      },
      body: JSON.stringify({
        messages: [{ role: 'user', text: 'У меня аллергия, замени сыр в шакшуке' }],
        modelMode: 'gemini-3.8-flash',
        thinkingLevel: 'minimal', // проверяем нормализацию
      }),
    });

    const res = await agentStreamPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/event-stream');

    const events = await readSseEvents(res);
    expect(modelsTried).toEqual(['gemini-3.8-flash', 'gemini-3.6-flash']);

    expect(events[0].event).toBe('meta');
    expect(events[0].data).toMatchObject({
      resolvedModel: 'gemini-3.6-flash',
      fallbackApplied: true,
    });

    const deltas = events.filter((e) => e.event === 'delta').map((e) => e.data.text).join('');
    expect(deltas).toBe('Вы можете заменить сыр на брынзу 1:1.');

    const toolCall = events.find((e) => e.event === 'tool_call');
    expect(toolCall?.data).toMatchObject({
      callId: 'tc_sub_1',
      name: 'substitute_ingredient',
    });

    const usage = events.find((e) => e.event === 'usage');
    expect(usage?.data).toEqual({ inputTokens: 310, outputTokens: 95 });

    const done = events[events.length - 1];
    expect(done.event).toBe('done');
  });

  it('POST /api/agent/stream исполняет серверный search_knowledge_base и продолжает стрим', async () => {
    let callCount = 0;

    setGeminiClientFactoryForTests(() => ({
      interactions: {
        create: async (params) => {
          callCount += 1;
          if (callCount === 1) {
            async function* firstPass() {
              yield {
                event_type: 'step.start',
                index: 0,
                step: {
                  type: 'function_call',
                  id: 'tc_kb_1',
                  name: 'search_knowledge_base',
                  arguments: { query: 'AQ. ключ AIza' },
                },
              };
              yield { event_type: 'step.stop', index: 0 };
              yield {
                event_type: 'interaction.completed',
                interaction: {
                  id: 'int_kb_1',
                  status: 'requires_action',
                  usage: { total_input_tokens: 200, total_output_tokens: 40 },
                },
              };
            }
            return firstPass();
          }

          // Проверяем, что во втором проходе последний шаг — function_result (инвариант #4)
          const steps = params.input as Array<{ type: string }>;
          expect(steps[steps.length - 1].type).toBe('function_result');

          async function* secondPass() {
            yield {
              event_type: 'step.delta',
              index: 0,
              delta: { type: 'text', text: 'Используйте новый ключ AQ. из Google AI Studio.' },
            };
            yield {
              event_type: 'interaction.completed',
              interaction: {
                id: 'int_kb_2',
                status: 'completed',
                usage: { total_input_tokens: 350, total_output_tokens: 60 },
              },
            };
          }
          return secondPass();
        },
      },
    }));

    const req = new Request('http://localhost:3000/api/agent/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Gemini-Key': TEST_AQ_KEY,
      },
      body: JSON.stringify({
        messages: [{ role: 'user', text: 'Почему AIza не подходит?' }],
        modelMode: 'auto',
      }),
    });

    const res = await agentStreamPost(req);
    const events = await readSseEvents(res);

    expect(callCount).toBe(2);
    expect(events.some((e) => e.event === 'tool_result' && e.data.name === 'search_knowledge_base')).toBe(true);
    const text = events.filter((e) => e.event === 'delta').map((e) => e.data.text).join('');
    expect(text).toContain('AQ.');
    expect(events.find((e) => e.event === 'usage')?.data).toEqual({
      inputTokens: 550,
      outputTokens: 100,
    });
  });
});
