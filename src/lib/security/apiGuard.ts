import { NextResponse } from 'next/server';
import { validateApiKeyFormat, redactApiKeys } from './keyValidator';
import { checkRateLimit, extractClientIp } from './rateLimit';

const MAX_BODY_BYTES = 8 * 1024 * 1024; // 8 МБ JSON envelope (5 МБ base64 ~ 6.7 МБ)
export const MAX_IMAGE_BINARY_BYTES = 5 * 1024 * 1024; // 5 МБ

export function jsonErrorResponse(
  status: number,
  code: string,
  message: string,
  extra?: Record<string, unknown>,
  extraHeaders?: Record<string, string>
): NextResponse {
  const safeMessage = redactApiKeys(message);
  return NextResponse.json(
    {
      error: {
        code,
        message: safeMessage,
        ...extra,
      },
    },
    {
      status,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        ...extraHeaders,
      },
    }
  );
}

export interface ApiGuardSuccess {
  ok: true;
  apiKey: string;
  requestId: string;
}

export interface ApiGuardFailure {
  ok: false;
  response: NextResponse;
}

export function guardApiRequest(
  request: Request,
  scope: 'proxy' | 'key_verify'
): ApiGuardSuccess | ApiGuardFailure {
  const requestId = request.headers.get('x-request-id') || crypto.randomUUID();

  // 1. Проверка размера тела запроса
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const length = Number(contentLengthHeader);
    if (Number.isFinite(length) && length > MAX_BODY_BYTES) {
      return {
        ok: false,
        response: jsonErrorResponse(
          413,
          'PAYLOAD_TOO_LARGE',
          'Размер запроса превышает 5 МБ. Загрузите фото меньшего размера.'
        ),
      };
    }
  }

  // 2. IP-based Rate Limiting
  const ip = extractClientIp(request.headers);
  const rl = checkRateLimit(scope, ip);
  if (!rl.allowed) {
    return {
      ok: false,
      response: jsonErrorResponse(
        429,
        'PROXY_RATE_LIMITED',
        `Превышен лимит запросов прокси. Повторите через ${rl.retryAfterSeconds} сек.`,
        { retryAfterSeconds: rl.retryAfterSeconds },
        { 'Retry-After': String(rl.retryAfterSeconds) }
      ),
    };
  }

  // 3. Строгая проверка формата AQ.-ключа (Zero-Logging: ключ никогда не логируется)
  const rawKey = request.headers.get('x-user-gemini-key');
  const validation = validateApiKeyFormat(rawKey);
  if (!validation.ok) {
    return {
      ok: false,
      response: jsonErrorResponse(
        400,
        validation.code ?? 'INVALID_PREFIX_EXPECTED_AQ',
        validation.userMessage ?? 'Неверный формат API-ключа.'
      ),
    };
  }

  return {
    ok: true,
    apiKey: rawKey!.trim(),
    requestId,
  };
}

export function estimateBase64Bytes(base64: string): number {
  const cleaned = base64.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0;
  return Math.floor((cleaned.length * 3) / 4) - padding;
}

export function stripBase64Prefix(base64: string): string {
  return base64.replace(/^data:[^;]+;base64,/, '').trim();
}
