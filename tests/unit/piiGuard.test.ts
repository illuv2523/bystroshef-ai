import { describe, expect, it } from 'vitest';
import {
  API_KEY_LEAK_WARNING,
  detectApiKeyLeak,
  stripApiKeysFromText,
} from '@/lib/security/piiGuard';

describe('piiGuard (перехват случайной вставки API-ключа в чат)', () => {
  it('перехватывает случайную вставку ключа AQ.* в сообщении', () => {
    const res = detectApiKeyLeak('Вот мой ключ AQ.Ab8RN6testSecretKey_12345, проверь его');
    expect(res.hasLeak).toBe(true);
    expect(res.warningMessage).toBe(API_KEY_LEAK_WARNING);
  });

  it('перехватывает случайную вставку старого ключа AIza* в сообщении', () => {
    const res = detectApiKeyLeak('Не работает AIzaSyTestKey1234567890');
    expect(res.hasLeak).toBe(true);
    expect(res.warningMessage).toBe(API_KEY_LEAK_WARNING);
  });

  it('пропускает обычные сообщения о ключах без самого секрета', () => {
    expect(detectApiKeyLeak('Как создать новый AQ.-ключ в Google AI Studio?')).toEqual({
      hasLeak: false,
    });
    expect(detectApiKeyLeak('Почему AIza не подходит для БыстроШеф AI?')).toEqual({
      hasLeak: false,
    });
    expect(detectApiKeyLeak('Чем заменить сыр в шакшуке за 10 минут?')).toEqual({
      hasLeak: false,
    });
  });

  it('вырезает ключи из диагностических отчётов', () => {
    const clean = stripApiKeysFromText('Диагностика с AQ.SecretKey999999 и AIzaSyOldKey999999');
    expect(clean).not.toContain('AQ.SecretKey999999');
    expect(clean).not.toContain('AIzaSyOldKey999999');
  });
});
