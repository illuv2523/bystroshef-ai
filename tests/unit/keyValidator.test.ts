import { describe, expect, it } from 'vitest';
import { redactApiKeys, validateApiKeyFormat } from '@/lib/security/keyValidator';

describe('keyValidator (AQ. vs AIza*)', () => {
  it('отклоняет устаревший ключ AIzaSyD... с кодом LEGACY_AIZA_KEY_UNSUPPORTED', () => {
    const res = validateApiKeyFormat('AIzaSyD1234567890abcdefghijk');
    expect(res.ok).toBe(false);
    expect(res.code).toBe('LEGACY_AIZA_KEY_UNSUPPORTED');
    expect(res.userMessage).toContain('AQ.');
  });

  it('отклоняет AIza вне зависимости от регистра', () => {
    const res = validateApiKeyFormat('aizaSyTestKey1234567890');
    expect(res.ok).toBe(false);
    expect(res.code).toBe('LEGACY_AIZA_KEY_UNSUPPORTED');
  });

  it('отклоняет пустую строку и пробелы с кодом KEY_EMPTY', () => {
    expect(validateApiKeyFormat('')).toMatchObject({ ok: false, code: 'KEY_EMPTY' });
    expect(validateApiKeyFormat('   \t\n  ')).toMatchObject({ ok: false, code: 'KEY_EMPTY' });
    expect(validateApiKeyFormat(null)).toMatchObject({ ok: false, code: 'KEY_EMPTY' });
  });

  it('отклоняет ключ без префикса AQ. с кодом INVALID_PREFIX_EXPECTED_AQ', () => {
    const res = validateApiKeyFormat('sk-1234567890abcdef');
    expect(res.ok).toBe(false);
    expect(res.code).toBe('INVALID_PREFIX_EXPECTED_AQ');
  });

  it('отклоняет AQ. с пробелами, недопустимыми символами или слишком короткий', () => {
    expect(validateApiKeyFormat('AQ.short')).toMatchObject({
      ok: false,
      code: 'INVALID_CHARACTERS',
    });
    expect(validateApiKeyFormat('AQ.Ab8RN6 invalid space')).toMatchObject({
      ok: false,
      code: 'INVALID_CHARACTERS',
    });
    expect(validateApiKeyFormat('AQ.Ab8RN6$%^&*()')).toMatchObject({
      ok: false,
      code: 'INVALID_CHARACTERS',
    });
  });

  it('принимает валидные ключи формата AQ.<произвольная_длина_и_символы>', () => {
    expect(validateApiKeyFormat('AQ.Ab8RN6xYz_12345-67890.abc')).toEqual({ ok: true });
    expect(
      validateApiKeyFormat('  AQ.VeryLongFutureAuthKey_0123456789abcdefghijklmnopqrstuvwxyz.v2  ')
    ).toEqual({ ok: true });
  });

  it('маскирует ключи AQ. и AIza в строках через redactApiKeys', () => {
    const redacted = redactApiKeys('Error for key AQ.SecretToken12345 and AIzaSySecretKey99999');
    expect(redacted).not.toContain('AQ.SecretToken12345');
    expect(redacted).not.toContain('AIzaSySecretKey99999');
    expect(redacted).toContain('[REDACTED_AQ_KEY]');
    expect(redacted).toContain('[REDACTED_AIZA_KEY]');
  });
});
