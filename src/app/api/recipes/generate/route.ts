import { NextResponse } from 'next/server';
import {
  MAX_IMAGE_BINARY_BYTES,
  estimateBase64Bytes,
  guardApiRequest,
  jsonErrorResponse,
  stripBase64Prefix,
} from '@/lib/security/apiGuard';
import {
  GenerateRecipesRequestSchema,
  GeneratedRecipesModelOutputSchema,
  RECIPES_JSON_SCHEMA,
} from '@/lib/gemini/schemas';
import {
  InteractionStepContent,
  buildSanitizedInteractionPayload,
  createGeminiClient,
  mapGeminiError,
} from '@/lib/gemini/client';
import { GeminiModelId, normalizeThinkingLevel } from '@/lib/gemini/models';
import {
  getFirstByteTimeoutMs,
  resolveFallbackModel,
  routeForRecipeGeneration,
} from '@/lib/gemini/router';
import {
  RECIPE_GENERATOR_SYSTEM_PROMPT,
  buildRecipeGenerationUserPrompt,
} from '@/lib/gemini/prompts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface InteractionResponseLike {
  output_text?: string;
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
  usage?: {
    total_input_tokens?: number;
    total_output_tokens?: number;
  };
}

function extractOutputText(interaction: InteractionResponseLike): string {
  if (typeof interaction.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }

  if (Array.isArray(interaction.steps)) {
    const chunks: string[] = [];
    for (const step of interaction.steps) {
      if (step.type === 'model_output' && Array.isArray(step.content)) {
        for (const item of step.content) {
          if (item.type === 'text' && typeof item.text === 'string') {
            chunks.push(item.text);
          }
        }
      }
    }
    return chunks.join('').trim();
  }

  return '';
}

function extractJsonBlock(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    return trimmed;
  }
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function runInteractionWithTimeout(
  apiKey: string,
  model: GeminiModelId,
  thinkingLevel: 'minimal' | 'low' | 'medium' | 'high',
  input: InteractionStepContent[],
  timeoutMs: number
): Promise<InteractionResponseLike> {
  const client = createGeminiClient(apiKey);
  const payload = buildSanitizedInteractionPayload({
    model,
    input,
    system_instruction: RECIPE_GENERATOR_SYSTEM_PROMPT,
    thinking_level: thinkingLevel,
    max_output_tokens: 4096,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: RECIPES_JSON_SCHEMA as unknown as Record<string, unknown>,
    },
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const result = await client.interactions.create(
      payload as unknown as Record<string, unknown>,
      { signal: controller.signal }
    );
    return result as InteractionResponseLike;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  const guard = guardApiRequest(request, 'proxy');
  if (!guard.ok) {
    return guard.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonErrorResponse(400, 'INVALID_JSON', 'Некорректное тело JSON-запроса.');
  }

  const parsedResult = GenerateRecipesRequestSchema.safeParse(body);
  if (!parsedResult.success) {
    const firstIssue = parsedResult.error.issues[0];
    return jsonErrorResponse(
      400,
      'VALIDATION_ERROR',
      firstIssue?.message || 'Проверьте параметры генерации рецептов.'
    );
  }

  const reqData = parsedResult.data;

  // Проверка бинарного размера изображения <= 5 МБ
  if (reqData.image) {
    const estimatedBytes = estimateBase64Bytes(reqData.image.base64Data);
    if (estimatedBytes > MAX_IMAGE_BINARY_BYTES) {
      return jsonErrorResponse(
        413,
        'PAYLOAD_TOO_LARGE',
        'Размер изображения превышает 5 МБ. Загрузите фото меньшего размера.'
      );
    }
  }

  const route = routeForRecipeGeneration(reqData);
  let resolvedModel: GeminiModelId = route.model;
  let resolvedThinkingLevel = route.thinkingLevel;
  let fallbackApplied = false;

  const inputParts: InteractionStepContent[] = [
    {
      type: 'text',
      text: buildRecipeGenerationUserPrompt(reqData),
    },
  ];

  if (reqData.image) {
    inputParts.push({
      type: 'image',
      data: stripBase64Prefix(reqData.image.base64Data),
      mime_type: reqData.image.mimeType,
    });
  }

  const timeoutMs = Math.max(getFirstByteTimeoutMs(), 25_000);
  let interaction: InteractionResponseLike;

  try {
    interaction = await runInteractionWithTimeout(
      guard.apiKey,
      resolvedModel,
      resolvedThinkingLevel,
      inputParts,
      timeoutMs
    );
  } catch (err) {
    const mapped = mapGeminiError(err);
    const fallbackModel = resolveFallbackModel(resolvedModel);

    // Fallback выполняется однократно только при 503 или таймауте (НЕ при 429)
    if (mapped.isRetryable503OrTimeout && fallbackModel) {
      try {
        resolvedModel = fallbackModel;
        resolvedThinkingLevel = normalizeThinkingLevel(fallbackModel, resolvedThinkingLevel);
        fallbackApplied = true;
        interaction = await runInteractionWithTimeout(
          guard.apiKey,
          resolvedModel,
          resolvedThinkingLevel,
          inputParts,
          timeoutMs
        );
      } catch (fallbackErr) {
        const mappedFallback = mapGeminiError(fallbackErr);
        return jsonErrorResponse(
          mappedFallback.httpStatus,
          mappedFallback.code,
          mappedFallback.message,
          { suggestedModel: mappedFallback.suggestedModel }
        );
      }
    } else {
      return jsonErrorResponse(mapped.httpStatus, mapped.code, mapped.message, {
        suggestedModel: mapped.suggestedModel,
      });
    }
  }

  const rawText = extractOutputText(interaction);
  if (!rawText) {
    return jsonErrorResponse(
      502,
      'EMPTY_MODEL_RESPONSE',
      'Модель вернула пустой ответ. Попробуйте повторить запрос.'
    );
  }

  try {
    const parsedJson = JSON.parse(extractJsonBlock(rawText));
    const validatedOutput = GeneratedRecipesModelOutputSchema.parse(parsedJson);

    return NextResponse.json(
      {
        meta: {
          resolvedModel,
          thinkingLevel: resolvedThinkingLevel,
          fallbackApplied,
          detectedIngredientsFromPhoto: validatedOutput.detectedIngredientsFromPhoto,
          usage: {
            inputTokens: interaction.usage?.total_input_tokens ?? 0,
            outputTokens: interaction.usage?.total_output_tokens ?? 0,
          },
        },
        recipes: validatedOutput.recipes,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'X-Request-Id': guard.requestId,
        },
      }
    );
  } catch {
    return jsonErrorResponse(
      502,
      'INVALID_STRUCTURED_OUTPUT',
      'Не удалось разобрать структурированный ответ рецепта. Попробуйте повторить запрос.'
    );
  }
}
