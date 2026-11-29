import { NextResponse } from 'next/server';
import { guardApiRequest, jsonErrorResponse } from '@/lib/security/apiGuard';
import {
  buildSanitizedInteractionPayload,
  createGeminiClient,
  mapGeminiError,
} from '@/lib/gemini/client';
import { AVAILABLE_MODELS } from '@/lib/gemini/models';
import { getFirstByteTimeoutMs } from '@/lib/gemini/router';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const guard = guardApiRequest(request, 'key_verify');
  if (!guard.ok) {
    return guard.response;
  }

  const startedAt = Date.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), getFirstByteTimeoutMs());

  try {
    // Поглощаем опциональное пустое JSON-тело без ошибок
    await request.text().catch(() => '');

    const client = createGeminiClient(guard.apiKey);
    const payload = buildSanitizedInteractionPayload({
      model: 'gemini-3.5-flash-lite',
      input: 'ping',
      thinking_level: 'minimal',
      max_output_tokens: 8,
    });

    await client.interactions.create(payload as unknown as Record<string, unknown>, {
      signal: controller.signal,
    });

    const latencyMs = Math.max(1, Date.now() - startedAt);

    return NextResponse.json(
      {
        valid: true,
        keyFormat: 'AQ',
        availableModels: [...AVAILABLE_MODELS],
        latencyMs,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'X-Request-Id': guard.requestId,
        },
      }
    );
  } catch (err) {
    const mapped = mapGeminiError(err);
    return jsonErrorResponse(mapped.httpStatus, mapped.code, mapped.message, {
      suggestedModel: mapped.suggestedModel,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
