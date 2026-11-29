import { GoogleGenAI } from '@google/genai';
import {
  GeminiModelId,
  MODEL_REGISTRY,
  ThinkingLevel,
  normalizeThinkingLevel,
} from './models';
import { redactApiKeys } from '../security/keyValidator';

export interface InteractionStepContent {
  type: 'text' | 'image';
  text?: string;
  data?: string;
  mime_type?: string;
}

export interface InteractionStep {
  type: 'user_input' | 'model_output' | 'function_call' | 'function_result';
  content?: InteractionStepContent[];
  id?: string;
  call_id?: string;
  name?: string;
  arguments?: Record<string, unknown>;
  result?: string | Record<string, unknown>;
  is_error?: boolean;
}

export interface SanitizedInteractionRequest {
  model: GeminiModelId;
  input: string | InteractionStep[] | InteractionStepContent[];
  system_instruction?: string;
  generation_config: {
    thinking_level: ThinkingLevel;
    max_output_tokens?: number;
  };
  response_format?: {
    type: 'text';
    mime_type: 'application/json';
    schema: Record<string, unknown>;
  };
  tools?: Array<{
    type: 'function';
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  }>;
  stream?: boolean;
  store?: boolean;
}

export interface GeminiClientLike {
  interactions: {
    create: (params: Record<string, unknown>, options?: { signal?: AbortSignal }) => Promise<unknown>;
  };
}

type ClientFactory = (apiKey: string) => GeminiClientLike;

let customClientFactory: ClientFactory | null = null;

/**
 * Создаёт stateless-клиент @google/genai строго на время одного HTTP-запроса.
 * Ключ не кэшируется и не сохраняется между запросами.
 */
export function createGeminiClient(apiKey: string): GeminiClientLike {
  if (customClientFactory) {
    return customClientFactory(apiKey);
  }
  return new GoogleGenAI({ apiKey }) as unknown as GeminiClientLike;
}

export function setGeminiClientFactoryForTests(factory: ClientFactory | null): void {
  customClientFactory = factory;
}

const FORBIDDEN_GENERATION_KEYS = new Set([
  'temperature',
  'top_p',
  'top_k',
  'topP',
  'topK',
]);

/**
 * Централизованный санитайзер запросов к Interactions API.
 * Гарантирует соблюдение всех архитектурных инвариантов:
 * - Модель входит в MODEL_REGISTRY (исключён gemini-3.5-flash).
 * - thinking_level нормализован (gemini-3.8-flash не получает 'minimal').
 * - Устаревшие параметры temperature, top_p, top_k удалены полностью.
 * - Последний turn в массиве шагов никогда не является 'model_output'.
 */
export function buildSanitizedInteractionPayload(raw: {
  model: GeminiModelId;
  input: string | InteractionStep[] | InteractionStepContent[];
  system_instruction?: string;
  thinking_level?: ThinkingLevel;
  max_output_tokens?: number;
  response_format?: SanitizedInteractionRequest['response_format'];
  tools?: SanitizedInteractionRequest['tools'];
  stream?: boolean;
  extraConfig?: Record<string, unknown>;
}): SanitizedInteractionRequest {
  if (!Object.prototype.hasOwnProperty.call(MODEL_REGISTRY, raw.model)) {
    throw new Error(`Unsupported Gemini model: ${String(raw.model)}`);
  }

  // Запрет prefilled model turns
  if (Array.isArray(raw.input) && raw.input.length > 0) {
    const lastItem = raw.input[raw.input.length - 1];
    if ('type' in lastItem && lastItem.type === 'model_output') {
      throw new Error(
        'Prefilled model turns are forbidden: final turn must be user_input or function_result.'
      );
    }
  }

  const thinkingLevel = normalizeThinkingLevel(raw.model, raw.thinking_level);

  const generationConfig: Record<string, unknown> = {
    thinking_level: thinkingLevel,
  };

  if (typeof raw.max_output_tokens === 'number' && raw.max_output_tokens > 0) {
    generationConfig.max_output_tokens = raw.max_output_tokens;
  }

  // Явная зачистка запрещённых параметров, даже если кто-то передал extraConfig
  if (raw.extraConfig) {
    for (const [k, v] of Object.entries(raw.extraConfig)) {
      if (!FORBIDDEN_GENERATION_KEYS.has(k) && v !== undefined) {
        generationConfig[k] = v;
      }
    }
  }

  // Двойная страховка от попадания запрещённых полей
  for (const forbidden of FORBIDDEN_GENERATION_KEYS) {
    delete generationConfig[forbidden];
  }

  const payload: SanitizedInteractionRequest = {
    model: raw.model,
    input: raw.input,
    generation_config: generationConfig as SanitizedInteractionRequest['generation_config'],
    store: false,
  };

  if (raw.system_instruction) {
    payload.system_instruction = raw.system_instruction;
  }
  if (raw.response_format) {
    payload.response_format = raw.response_format;
  }
  if (raw.tools && raw.tools.length > 0) {
    payload.tools = raw.tools;
  }
  if (raw.stream) {
    payload.stream = true;
  }

  return payload;
}

export interface MappedApiError {
  httpStatus: number;
  code: string;
  message: string;
  suggestedModel?: GeminiModelId;
  isRetryable503OrTimeout: boolean;
}

export function extractErrorHttpStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as Record<string, unknown>;
  if (typeof e.status === 'number') return e.status;
  if (typeof e.statusCode === 'number') return e.statusCode;
  if (typeof e.code === 'number') return e.code;
  if (e.error && typeof e.error === 'object') {
    const nested = e.error as Record<string, unknown>;
    if (typeof nested.code === 'number') return nested.code;
    if (typeof nested.status === 'number') return nested.status;
  }
  return undefined;
}

export function mapGeminiError(err: unknown): MappedApiError {
  const status = extractErrorHttpStatus(err);
  const rawMessage = redactApiKeys(
    err instanceof Error ? err.message : typeof err === 'string' ? err : 'Неизвестная ошибка Gemini API'
  );
  const lower = rawMessage.toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('unauthenticated') ||
    lower.includes('permission_denied') ||
    lower.includes('invalid api key')
  ) {
    return {
      httpStatus: status === 403 ? 403 : 401,
      code: 'GEMINI_KEY_INVALID_OR_REVOKED',
      message: 'Ключ недействителен, отозван или не имеет доступа к Gemini API.',
      isRetryable503OrTimeout: false,
    };
  }

  if (status === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      httpStatus: 429,
      code: 'GEMINI_QUOTA_EXCEEDED',
      message:
        'Превышена квота проекта в Google AI Studio (RPM/RPD). Попробуйте переключиться на Gemini 3.5 Flash-Lite или повторите позже.',
      suggestedModel: 'gemini-3.5-flash-lite',
      isRetryable503OrTimeout: false,
    };
  }

  if (status === 413 || lower.includes('payload too large') || lower.includes('request entity too large')) {
    return {
      httpStatus: 413,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Размер изображения превышает допустимый лимит (5 МБ). Загрузите фото меньшего размера.',
      isRetryable503OrTimeout: false,
    };
  }

  if (
    status === 503 ||
    status === 504 ||
    lower.includes('unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('timeout') ||
    lower.includes('aborted')
  ) {
    return {
      httpStatus: 503,
      code: 'MODEL_OVERLOADED',
      message: 'Модель временно перегружена или не ответила вовремя. Попробуйте повторить запрос.',
      isRetryable503OrTimeout: true,
    };
  }

  return {
    httpStatus: status && status >= 400 && status < 600 ? status : 502,
    code: 'GEMINI_UPSTREAM_ERROR',
    message: 'Не удалось получить ответ от Gemini API. Проверьте ключ и попробуйте снова.',
    isRetryable503OrTimeout: false,
  };
}
