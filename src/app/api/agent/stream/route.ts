import {
  MAX_IMAGE_BINARY_BYTES,
  estimateBase64Bytes,
  guardApiRequest,
  jsonErrorResponse,
  stripBase64Prefix,
} from '@/lib/security/apiGuard';
import { AgentStreamRequestSchema } from '@/lib/gemini/schemas';
import {
  InteractionStep,
  InteractionStepContent,
  buildSanitizedInteractionPayload,
  createGeminiClient,
  mapGeminiError,
} from '@/lib/gemini/client';
import { GeminiModelId, ThinkingLevel, normalizeThinkingLevel } from '@/lib/gemini/models';
import {
  getFirstByteTimeoutMs,
  getTotalStreamTimeoutMs,
  resolveFallbackModel,
  routeForAgentChat,
} from '@/lib/gemini/router';
import { buildAgentSystemInstruction } from '@/lib/gemini/prompts';
import {
  AGENT_TOOL_DECLARATIONS,
  executeServerTool,
  isServerTool,
} from '@/lib/gemini/tools';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface CapturedFunctionCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

interface StreamPassResult {
  emittedAnyChunk: boolean;
  functionCalls: CapturedFunctionCall[];
  inputTokens: number;
  outputTokens: number;
  finishReason: string;
}

function formatSseEvent(eventName: string, data: Record<string, unknown>): Uint8Array {
  const payload = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  return new TextEncoder().encode(payload);
}

function buildInitialSteps(
  messages: Array<{
    role: 'user' | 'model';
    text: string;
    image?: { mimeType: string; base64Data: string };
  }>
): InteractionStep[] {
  return messages.map((msg) => {
    const content: InteractionStepContent[] = [];
    if (msg.text.trim()) {
      content.push({ type: 'text', text: msg.text });
    }
    if (msg.image) {
      content.push({
        type: 'image',
        data: stripBase64Prefix(msg.image.base64Data),
        mime_type: msg.image.mimeType,
      });
    }
    if (content.length === 0) {
      content.push({ type: 'text', text: ' ' });
    }

    return {
      type: msg.role === 'user' ? 'user_input' : 'model_output',
      content,
    };
  });
}

async function runStreamPass(options: {
  apiKey: string;
  model: GeminiModelId;
  thinkingLevel: ThinkingLevel;
  systemInstruction: string;
  steps: InteractionStep[];
  emit: (event: string, data: Record<string, unknown>) => void;
  onFirstChunk?: () => void;
  firstByteTimeoutMs: number;
  totalTimeoutMs: number;
}): Promise<StreamPassResult> {
  const client = createGeminiClient(options.apiKey);
  const payload = buildSanitizedInteractionPayload({
    model: options.model,
    input: options.steps,
    system_instruction: options.systemInstruction,
    thinking_level: options.thinkingLevel,
    max_output_tokens: 4096,
    tools: AGENT_TOOL_DECLARATIONS,
    stream: true,
  });

  const controller = new AbortController();
  let receivedFirstEvent = false;
  let firstByteTimedOut = false;

  const firstByteTimer = setTimeout(() => {
    if (!receivedFirstEvent) {
      firstByteTimedOut = true;
      controller.abort();
    }
  }, options.firstByteTimeoutMs);

  const totalTimer = setTimeout(() => {
    controller.abort();
  }, options.totalTimeoutMs);

  const functionCallMap = new Map<number, { id: string; name: string; rawArgs: string; parsedArgs?: Record<string, unknown> }>();
  const finalizedCalls: CapturedFunctionCall[] = [];
  let inputTokens = 0;
  let outputTokens = 0;
  let finishReason = 'STOP';
  let emittedAnyChunk = false;

  try {
    const stream = (await client.interactions.create(
      payload as unknown as Record<string, unknown>,
      { signal: controller.signal }
    )) as AsyncIterable<Record<string, unknown>>;

    for await (const event of stream) {
      if (!receivedFirstEvent) {
        receivedFirstEvent = true;
        clearTimeout(firstByteTimer);
        options.onFirstChunk?.();
      }

      const eventType = String(event.event_type ?? '');

      if (eventType === 'step.start') {
        const step = event.step as Record<string, unknown> | undefined;
        const idx = typeof event.index === 'number' ? event.index : functionCallMap.size;
        if (step?.type === 'function_call') {
          const id = String(step.id || `tc_${idx + 1}`);
          const name = String(step.name || '');
          const argsObj =
            step.arguments && typeof step.arguments === 'object'
              ? (step.arguments as Record<string, unknown>)
              : undefined;
          functionCallMap.set(idx, {
            id,
            name,
            rawArgs: '',
            parsedArgs: argsObj,
          });
        }
      } else if (eventType === 'step.delta') {
        const delta = event.delta as Record<string, unknown> | undefined;
        if (delta?.type === 'text' && typeof delta.text === 'string' && delta.text.length > 0) {
          emittedAnyChunk = true;
          options.emit('delta', { text: delta.text });
        } else if (delta?.type === 'arguments_delta' && typeof delta.arguments === 'string') {
          const idx = typeof event.index === 'number' ? event.index : 0;
          const entry = functionCallMap.get(idx);
          if (entry) {
            entry.rawArgs += delta.arguments;
          }
        }
        const meta = event.metadata as { total_usage?: { total_input_tokens?: number; total_output_tokens?: number } } | undefined;
        if (meta?.total_usage) {
          inputTokens = meta.total_usage.total_input_tokens ?? inputTokens;
          outputTokens = meta.total_usage.total_output_tokens ?? outputTokens;
        }
      } else if (eventType === 'step.stop') {
        const idx = typeof event.index === 'number' ? event.index : -1;
        const entry = functionCallMap.get(idx);
        if (entry) {
          let resolvedArgs = entry.parsedArgs ?? {};
          if (entry.rawArgs.trim()) {
            try {
              resolvedArgs = JSON.parse(entry.rawArgs) as Record<string, unknown>;
            } catch {
              // сохраняем parsedArgs если уже были заполнены
            }
          }
          if (!finalizedCalls.some((c) => c.id === entry.id)) {
            finalizedCalls.push({
              id: entry.id,
              name: entry.name,
              arguments: resolvedArgs,
            });
          }
        }
      } else if (eventType === 'interaction.completed' || eventType === 'interaction.complete') {
        const interaction = event.interaction as Record<string, unknown> | undefined;
        const usage = interaction?.usage as
          | { total_input_tokens?: number; total_output_tokens?: number }
          | undefined;
        if (usage) {
          inputTokens = usage.total_input_tokens ?? inputTokens;
          outputTokens = usage.total_output_tokens ?? outputTokens;
        }
        if (Array.isArray(interaction?.steps)) {
          for (const step of interaction.steps as Array<Record<string, unknown>>) {
            if (step.type === 'function_call') {
              const id = String(step.id || `tc_${finalizedCalls.length + 1}`);
              const name = String(step.name || '');
              const args =
                step.arguments && typeof step.arguments === 'object'
                  ? (step.arguments as Record<string, unknown>)
                  : {};
              if (name && !finalizedCalls.some((c) => c.id === id)) {
                finalizedCalls.push({ id, name, arguments: args });
              }
            }
          }
        }
        if (typeof interaction?.status === 'string') {
          finishReason = interaction.status === 'completed' ? 'STOP' : interaction.status.toUpperCase();
        }
      } else if (eventType === 'error') {
        const errObj = event.error as { message?: string; code?: number } | undefined;
        const err = new Error(errObj?.message || 'Ошибка потока Gemini API') as Error & {
          status?: number;
        };
        if (typeof errObj?.code === 'number') {
          err.status = errObj.code;
        }
        throw err;
      }
    }

    // Добрать вызовы, если step.stop не пришёл
    for (const entry of functionCallMap.values()) {
      if (!finalizedCalls.some((c) => c.id === entry.id)) {
        let resolvedArgs = entry.parsedArgs ?? {};
        if (entry.rawArgs.trim()) {
          try {
            resolvedArgs = JSON.parse(entry.rawArgs) as Record<string, unknown>;
          } catch {
            // noop
          }
        }
        if (entry.name) {
          finalizedCalls.push({ id: entry.id, name: entry.name, arguments: resolvedArgs });
        }
      }
    }

    return {
      emittedAnyChunk,
      functionCalls: finalizedCalls,
      inputTokens,
      outputTokens,
      finishReason,
    };
  } catch (err) {
    if (firstByteTimedOut) {
      const timeoutErr = new Error('First byte timeout exceeded') as Error & { status?: number };
      timeoutErr.status = 503;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(firstByteTimer);
    clearTimeout(totalTimer);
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

  const parsedResult = AgentStreamRequestSchema.safeParse(body);
  if (!parsedResult.success) {
    const firstIssue = parsedResult.error.issues[0];
    return jsonErrorResponse(
      400,
      'VALIDATION_ERROR',
      firstIssue?.message || 'Проверьте формат сообщений.'
    );
  }

  const reqData = parsedResult.data;

  for (const msg of reqData.messages) {
    if (msg.image && estimateBase64Bytes(msg.image.base64Data) > MAX_IMAGE_BINARY_BYTES) {
      return jsonErrorResponse(
        413,
        'PAYLOAD_TOO_LARGE',
        'Размер изображения превышает 5 МБ. Загрузите фото меньшего размера.'
      );
    }
  }

  const route = routeForAgentChat(reqData);
  const systemInstruction = buildAgentSystemInstruction(reqData.activeContext);
  const steps = buildInitialSteps(reqData.messages);
  const firstByteTimeoutMs = getFirstByteTimeoutMs();
  const totalTimeoutMs = getTotalStreamTimeoutMs();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: string, data: Record<string, unknown>) => {
        try {
          controller.enqueue(formatSseEvent(event, data));
        } catch {
          // Клиент закрыл соединение
        }
      };

      let resolvedModel: GeminiModelId = route.model;
      let resolvedThinkingLevel: ThinkingLevel = route.thinkingLevel;
      let fallbackApplied = false;
      let metaEmitted = false;
      let totalInputTokens = 0;
      let totalOutputTokens = 0;

      const emitMetaOnce = () => {
        if (!metaEmitted) {
          metaEmitted = true;
          emit('meta', {
            resolvedModel,
            thinkingLevel: resolvedThinkingLevel,
            fallbackApplied,
          });
        }
      };

      try {
        let passResult: StreamPassResult;

        try {
          passResult = await runStreamPass({
            apiKey: guard.apiKey,
            model: resolvedModel,
            thinkingLevel: resolvedThinkingLevel,
            systemInstruction,
            steps,
            emit,
            onFirstChunk: emitMetaOnce,
            firstByteTimeoutMs,
            totalTimeoutMs,
          });
        } catch (err) {
          const mapped = mapGeminiError(err);
          const fallbackModel = resolveFallbackModel(resolvedModel);

          // Однократный fallback при 503 или таймауте > 15с до первого чанка (НИКОГДА при 429)
          if (!metaEmitted && mapped.isRetryable503OrTimeout && fallbackModel) {
            resolvedModel = fallbackModel;
            resolvedThinkingLevel = normalizeThinkingLevel(fallbackModel, resolvedThinkingLevel);
            fallbackApplied = true;

            passResult = await runStreamPass({
              apiKey: guard.apiKey,
              model: resolvedModel,
              thinkingLevel: resolvedThinkingLevel,
              systemInstruction,
              steps,
              emit,
              onFirstChunk: emitMetaOnce,
              firstByteTimeoutMs,
              totalTimeoutMs,
            });
          } else {
            throw err;
          }
        }

        emitMetaOnce();
        totalInputTokens += passResult.inputTokens;
        totalOutputTokens += passResult.outputTokens;

        // Разделяем серверные и клиентские вызовы инструментов
        const serverCalls = passResult.functionCalls.filter((c) => isServerTool(c.name));
        const clientCalls = passResult.functionCalls.filter((c) => !isServerTool(c.name));

        // Клиентские инструменты отправляем через SSE tool_call
        for (const call of clientCalls) {
          emit('tool_call', {
            callId: call.id,
            name: call.name,
            args: call.arguments,
          });
        }

        // Серверные инструменты (search_knowledge_base) исполняем прямо внутри прокси
        if (serverCalls.length > 0) {
          const continuationSteps: InteractionStep[] = [...steps];

          for (const call of serverCalls) {
            const executed = executeServerTool(call.name, call.arguments);
            emit('tool_result', {
              callId: call.id,
              name: call.name,
              summary: executed.summary,
            });

            continuationSteps.push({
              type: 'function_call',
              id: call.id,
              name: call.name,
              arguments: call.arguments,
            });
            continuationSteps.push({
              type: 'function_result',
              call_id: call.id,
              name: call.name,
              result: JSON.stringify(executed.output),
            });
          }

          // Второй проход: финальный шаг — function_result (инвариант #4 соблюдён)
          const followUp = await runStreamPass({
            apiKey: guard.apiKey,
            model: resolvedModel,
            thinkingLevel: resolvedThinkingLevel,
            systemInstruction,
            steps: continuationSteps,
            emit,
            firstByteTimeoutMs,
            totalTimeoutMs,
          });

          totalInputTokens += followUp.inputTokens;
          totalOutputTokens += followUp.outputTokens;

          for (const call of followUp.functionCalls.filter((c) => !isServerTool(c.name))) {
            emit('tool_call', {
              callId: call.id,
              name: call.name,
              args: call.arguments,
            });
          }

          emit('usage', {
            inputTokens: totalInputTokens,
            outputTokens: totalOutputTokens,
          });
          emit('done', { finishReason: followUp.finishReason || 'STOP' });
        } else {
          emit('usage', {
            inputTokens: totalInputTokens,
            outputTokens: totalOutputTokens,
          });
          emit('done', { finishReason: passResult.finishReason || 'STOP' });
        }
      } catch (err) {
        const mapped = mapGeminiError(err);
        emit('error', {
          code: mapped.code,
          message: mapped.message,
          ...(mapped.suggestedModel ? { suggestedModel: mapped.suggestedModel } : {}),
        });
      } finally {
        try {
          controller.close();
        } catch {
          // noop
        }
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      'X-Request-Id': guard.requestId,
    },
  });
}
