'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import clsx from 'clsx';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { validateApiKeyFormat } from '@/lib/security/keyValidator';
import { KeyPersistenceMode } from '@/lib/security/keyVault';
import { useFocusTrap } from '@/lib/useFocusTrap';

export function KeyConnectModal() {
  const isOpen = useAppStore((s) => s.isKeyModalOpen);
  const closeKeyModal = useAppStore((s) => s.closeKeyModal);
  const setKeyConnected = useAppStore((s) => s.setKeyConnected);
  const keyStatus = useAppStore((s) => s.keyStatus);
  const keyPersistence = useAppStore((s) => s.keyPersistence);
  const forgetKey = useAppStore((s) => s.forgetKey);
  const pendingGenerateAfterKey = useAppStore((s) => s.pendingGenerateAfterKey);

  const [rawKey, setRawKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [persistence, setPersistence] = useState<KeyPersistenceMode>(keyPersistence);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(isOpen, dialogRef, closeKeyModal);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorCode(null);
    setErrorMessage(null);

    // Клиентская пре-валидация: жёстко блокирует AIza* без отправки сетевого запроса
    const precheck = validateApiKeyFormat(rawKey);
    if (!precheck.ok) {
      setErrorCode(precheck.code ?? 'INVALID_PREFIX_EXPECTED_AQ');
      setErrorMessage(precheck.userMessage ?? 'Неверный формат ключа.');
      return;
    }

    setIsVerifying(true);
    try {
      const response = await fetch('/api/key/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Gemini-Key': rawKey.trim(),
          'X-Request-Id': crypto.randomUUID(),
        },
        body: JSON.stringify({}),
      });

      const data = await response.json();

      if (!response.ok) {
        const err = data?.error ?? {};
        setErrorCode(err.code || 'GEMINI_KEY_INVALID_OR_REVOKED');
        setErrorMessage(
          err.message || 'Не удалось проверить ключ. Убедитесь, что ключ активен в Google AI Studio.'
        );
        return;
      }

      const latencyMs = typeof data.latencyMs === 'number' ? data.latencyMs : 0;
      const validKey = rawKey.trim();
      setRawKey('');
      toast.success('AQ.-ключ подтверждён', {
        description: `Доступны Gemini 3.5 / 3.6 / 3.8 Flash · пинг ${latencyMs} мс`,
      });
      await setKeyConnected(validKey, persistence, latencyMs);
    } catch {
      setErrorCode('NETWORK_ERROR');
      setErrorMessage('Ошибка соединения с сервером проверки. Попробуйте снова.');
    } finally {
      setIsVerifying(false);
    }
  };

  const isLegacyAiza = errorCode === 'LEGACY_AIZA_KEY_UNSUPPORTED';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="key-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E0D0C]/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="key-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeKeyModal();
          }}
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 4 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            style={{ transformOrigin: 'center' }}
            className="surface-raised relative w-full max-w-lg rounded-[26px] p-6 outline-none"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#D94E1F]/12 text-[#D94E1F] dark:bg-[#F06533]/18 dark:text-[#F06533]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="key-modal-title"
                    className="text-lg font-extrabold tracking-[-0.02em] text-[#171412] dark:text-[#F5F2EE]"
                  >
                    Подключение Google AI Studio (BYOK)
                  </h2>
                  <p className="text-xs text-[#665E57] dark:text-[#A19990]">
                    Требуется новый Authorization API Key формата{' '}
                    <code className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      AQ.
                    </code>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeKeyModal}
                aria-label="Закрыть окно"
                className="pressable rounded-xl p-1.5 text-[#665E57] hover:bg-[#F4F1EC] hover:text-[#171412] dark:text-[#A19990] dark:hover:bg-[#24201D] dark:hover:text-[#F5F2EE]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {pendingGenerateAfterKey && (
              <div className="mt-4 rounded-2xl bg-[#D94E1F]/10 px-3.5 py-2.5 text-xs font-medium text-[#9A3310] dark:bg-[#F06533]/16 dark:text-[#FCA582]">
                Ваш запрос рецептов сохранён и запустится автоматически сразу после подтверждения
                ключа.
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="aq-key-input"
                  className="mb-1.5 block text-xs font-bold text-[#171412] dark:text-[#F5F2EE]"
                >
                  Authorization API Key (<code className="font-mono">AQ....</code>)
                </label>
                <div className="relative">
                  <input
                    id="aq-key-input"
                    data-testid="aq-key-input"
                    type={showKey ? 'text' : 'password'}
                    value={rawKey}
                    onChange={(e) => {
                      setRawKey(e.target.value);
                      if (errorMessage) {
                        setErrorCode(null);
                        setErrorMessage(null);
                      }
                    }}
                    placeholder="AQ.Ab8RN6..."
                    autoComplete="off"
                    spellCheck={false}
                    className={clsx(
                      'w-full rounded-2xl bg-[#F4F1EC] py-2.5 pl-3.5 pr-11 font-mono text-sm text-[#171412] outline-none transition-[box-shadow,background-color] duration-150 dark:bg-[#11100E] dark:text-[#F5F2EE]',
                      errorMessage
                        ? 'shadow-[inset_0_0_0_1.5px_#EF4444,0_0_0_4px_rgba(239,68,68,0.12)]'
                        : 'shadow-[inset_0_0_0_1px_rgba(23,20,18,0.08)] focus:bg-white focus:shadow-[inset_0_0_0_1.5px_#D94E1F,0_0_0_4px_rgba(217,78,31,0.12)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] dark:focus:bg-[#171513] dark:focus:shadow-[inset_0_0_0_1.5px_#F06533,0_0_0_4px_rgba(240,101,51,0.16)]'
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => !prev)}
                    aria-label={showKey ? 'Скрыть ключ' : 'Показать ключ'}
                    className="pressable absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#665E57] hover:text-[#171412] dark:text-[#A19990] dark:hover:text-[#F5F2EE]"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  data-testid="key-error-banner"
                  className="rounded-2xl bg-red-500/10 p-3.5 text-sm text-red-900 shadow-[inset_0_0_0_1px_rgba(239,68,68,0.25)] dark:bg-red-500/15 dark:text-red-200"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                    <div className="space-y-2">
                      <p className="font-medium leading-snug">{errorMessage}</p>
                      {isLegacyAiza && (
                        <div className="rounded-xl bg-white/85 p-3 text-xs text-[#4A433D] dark:bg-[#171513]/90 dark:text-[#C8C0B7]">
                          <div className="mb-1.5 flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-red-500/15 px-1.5 py-0.5 font-mono font-bold text-red-700 dark:text-red-300">
                              AIza... (устарел)
                            </span>
                            <span>→</span>
                            <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                              AQ.... (поддерживается)
                            </span>
                          </div>
                          <p>
                            Откройте Google AI Studio, создайте новый Authorization API Key с
                            префиксом <code className="font-mono font-semibold">AQ.</code> и вставьте
                            его сюда.
                          </p>
                          <a
                            href="https://aistudio.google.com/apikey"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1 font-bold text-[#D94E1F] underline hover:text-[#BF4116] dark:text-[#F06533]"
                          >
                            Создать ключ в Google AI Studio
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Режим хранения ключа */}
              <fieldset className="space-y-2.5 rounded-2xl bg-[#F4F1EC]/85 p-3.5 shadow-[inset_0_0_0_1px_rgba(23,20,18,0.06)] dark:bg-[#11100E] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
                <legend className="px-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#665E57] dark:text-[#A19990]">
                  Хранение ключа в браузере
                </legend>
                <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                  <input
                    type="radio"
                    name="key-persistence"
                    value="session"
                    checked={persistence === 'session'}
                    onChange={() => setPersistence('session')}
                    className="mt-1 accent-[#D94E1F]"
                  />
                  <div>
                    <span className="font-semibold text-[#171412] dark:text-[#F5F2EE]">
                      Только на эту сессию (рекомендуется)
                    </span>
                    <p className="text-xs text-[#665E57] dark:text-[#A19990]">
                      Хранится в <code className="font-mono">sessionStorage</code> и исчезает при
                      закрытии вкладки.
                    </p>
                  </div>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                  <input
                    type="radio"
                    name="key-persistence"
                    value="device_encrypted"
                    checked={persistence === 'device_encrypted'}
                    onChange={() => setPersistence('device_encrypted')}
                    className="mt-1 accent-[#D94E1F]"
                  />
                  <div>
                    <span className="font-semibold text-[#171412] dark:text-[#F5F2EE]">
                      Запомнить на устройстве (AES-GCM 256-bit)
                    </span>
                    <p className="text-xs text-[#665E57] dark:text-[#A19990]">
                      Шифруется Web Crypto API с неэкспортируемым ключом в IndexedDB.
                    </p>
                  </div>
                </label>
              </fieldset>

              {/* Zero-Persistence гарантия */}
              <div className="flex items-start gap-2.5 rounded-2xl bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <p>
                  <strong>Zero-Persistence на сервере:</strong> ключ передаётся только по HTTPS в
                  заголовке запроса, не сохраняется в БД и исключён из логов.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {keyStatus === 'connected' ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await forgetKey();
                      toast.info('Ключ удалён с устройства');
                      closeKeyModal();
                    }}
                    className="pressable text-xs font-bold text-red-600 hover:underline dark:text-red-400"
                  >
                    Забыть текущий ключ
                  </button>
                ) : (
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#665E57] hover:text-[#D94E1F] dark:text-[#A19990] dark:hover:text-[#F06533]"
                  >
                    Получить ключ в AI Studio
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={closeKeyModal}
                    className="pressable surface-hairline rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#4A433D] hover:bg-[#F4F1EC] dark:bg-[#1F1C19] dark:text-[#C8C0B7]"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    disabled={isVerifying}
                    data-testid="verify-key-submit"
                    className="pressable inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#E55825] to-[#C94417] px-5 py-2 text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_8px_rgba(217,78,31,0.35)] hover:from-[#EB612E] hover:to-[#D4491A] disabled:opacity-65"
                  >
                    {isVerifying ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Проверяем 3.5 Lite...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        Проверить и подключить
                      </>
                    )}
                  </button>
                </div>
              </div>

              {keyStatus === 'connected' && !errorMessage && (
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Ключ уже подключён. Введите новый, если хотите заменить его.</span>
                </div>
              )}
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
