const API_KEY_LEAK_PATTERN = /(AQ\.[A-Za-z0-9._-]{8,}|AIza[A-Za-z0-9_-]{10,})/g;

export interface PiiGuardResult {
  hasLeak: boolean;
  warningMessage?: string;
}

export const API_KEY_LEAK_WARNING =
  'Похоже, вы вставили API-ключ в текст чата. В целях безопасности удалите его из сообщения и введите через окно настроек ключа.';

export function detectApiKeyLeak(text: string): PiiGuardResult {
  if (!text) {
    return { hasLeak: false };
  }

  API_KEY_LEAK_PATTERN.lastIndex = 0;
  const matched = API_KEY_LEAK_PATTERN.test(text);
  API_KEY_LEAK_PATTERN.lastIndex = 0;

  if (matched) {
    return {
      hasLeak: true,
      warningMessage: API_KEY_LEAK_WARNING,
    };
  }

  return { hasLeak: false };
}

export function stripApiKeysFromText(text: string): string {
  return text.replace(API_KEY_LEAK_PATTERN, '[REDACTED_KEY]');
}
