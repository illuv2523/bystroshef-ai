export type KeyValidationErrorCode =
  | 'KEY_EMPTY'
  | 'LEGACY_AIZA_KEY_UNSUPPORTED'
  | 'INVALID_PREFIX_EXPECTED_AQ'
  | 'INVALID_CHARACTERS';

export interface KeyValidationResult {
  ok: boolean;
  code?: KeyValidationErrorCode;
  userMessage?: string;
}

export function validateApiKeyFormat(rawKey: string | null | undefined): KeyValidationResult {
  const key = (rawKey ?? '').trim();

  if (!key) {
    return {
      ok: false,
      code: 'KEY_EMPTY',
      userMessage: 'Введите Authorization API Key из Google AI Studio (начинается с AQ.).',
    };
  }

  // Жёсткая блокировка устаревших стандартных ключей
  if (/^AIza/i.test(key)) {
    return {
      ok: false,
      code: 'LEGACY_AIZA_KEY_UNSUPPORTED',
      userMessage:
        'Обнаружен устаревший формат ключа (AIza...). Сервис поддерживает только новые Auth-ключи Google AI Studio, начинающиеся с AQ. Создайте новый ключ в Google AI Studio.',
    };
  }

  // Обязательный префикс нового Auth-ключа (без жёсткой фиксации длины суффикса)
  if (!key.startsWith('AQ.')) {
    return {
      ok: false,
      code: 'INVALID_PREFIX_EXPECTED_AQ',
      userMessage:
        'Неверный формат ключа. Новый Authorization API Key Google AI Studio должен начинаться с префикса AQ.',
    };
  }

  // Проверка на допустимые печатные ASCII-символы без пробелов и управляющих символов
  if (key.length < 10 || !/^AQ\.[A-Za-z0-9._-]+$/.test(key)) {
    return {
      ok: false,
      code: 'INVALID_CHARACTERS',
      userMessage:
        'Ключ содержит недопустимые символы или скопирован не полностью. Проверьте ключ в Google AI Studio.',
    };
  }

  return { ok: true };
}

/**
 * Redacts any AQ. or AIza* keys from diagnostic strings or error logs.
 * Enforces the Zero-Persistence / Zero-Logging invariant.
 */
export function redactApiKeys(input: string): string {
  return input
    .replace(/AQ\.[A-Za-z0-9._-]+/g, '[REDACTED_AQ_KEY]')
    .replace(/AIza[A-Za-z0-9_-]+/gi, '[REDACTED_AIZA_KEY]');
}
