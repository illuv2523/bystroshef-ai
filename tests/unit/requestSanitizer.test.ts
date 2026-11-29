import { describe, expect, it } from 'vitest';
import { buildSanitizedInteractionPayload } from '@/lib/gemini/client';
import { AgentStreamRequestSchema } from '@/lib/gemini/schemas';
import { POST as agentStreamPost } from '@/app/api/agent/stream/route';

describe('requestSanitizer (устаревшие параметры и prefilled model turns)', () => {
  it('гарантирует отсутствие полей temperature, top_p, top_k в payload к @google/genai', () => {
    const sanitized = buildSanitizedInteractionPayload({
      model: 'gemini-3.8-flash',
      input: 'Подбери ужин без глютена',
      thinking_level: 'minimal', // должно повыситься до low
      max_output_tokens: 1024,
      extraConfig: {
        temperature: 0.9,
        top_p: 0.95,
        top_k: 40,
        topP: 0.9,
        topK: 20,
      },
    });

    const config = sanitized.generation_config as Record<string, unknown>;
    expect(config).not.toHaveProperty('temperature');
    expect(config).not.toHaveProperty('top_p');
    expect(config).not.toHaveProperty('top_k');
    expect(config).not.toHaveProperty('topP');
    expect(config).not.toHaveProperty('topK');
    expect(config.thinking_level).toBe('low');
    expect(config.max_output_tokens).toBe(1024);
  });

  it('выбрасывает ошибку при попытке передать prefilled model turn в buildSanitizedInteractionPayload', () => {
    expect(() =>
      buildSanitizedInteractionPayload({
        model: 'gemini-3.6-flash',
        input: [
          { type: 'user_input', content: [{ type: 'text', text: 'Привет' }] },
          { type: 'model_output', content: [{ type: 'text', text: 'Начну ответ...' }] },
        ],
      })
    ).toThrow(/Prefilled model turns are forbidden/i);
  });

  it('разрешает финальный function_result turn', () => {
    const payload = buildSanitizedInteractionPayload({
      model: 'gemini-3.6-flash',
      input: [
        { type: 'user_input', content: [{ type: 'text', text: 'Про ключ AQ.' }] },
        { type: 'function_call', id: 'tc_1', name: 'search_knowledge_base', arguments: { query: 'AQ' } },
        { type: 'function_result', call_id: 'tc_1', name: 'search_knowledge_base', result: '{}' },
      ],
    });
    expect(Array.isArray(payload.input)).toBe(true);
  });

  it('AgentStreamRequestSchema и /api/agent/stream возвращают 400 при финальном role: model', async () => {
    const parsed = AgentStreamRequestSchema.safeParse({
      messages: [
        { role: 'user', text: 'Привет' },
        { role: 'model', text: 'Незавершённый ответ модели' },
      ],
    });
    expect(parsed.success).toBe(false);

    const req = new Request('http://localhost:3000/api/agent/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Gemini-Key': 'AQ.ValidTestKey_1234567890',
      },
      body: JSON.stringify({
        messages: [
          { role: 'user', text: 'Привет' },
          { role: 'model', text: 'Prefilled turn' },
        ],
      }),
    });

    const res = await agentStreamPost(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe('VALIDATION_ERROR');
  });
});
