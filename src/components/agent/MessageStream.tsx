'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import clsx from 'clsx';
import {
  AlertTriangle,
  Check,
  Copy,
  Info,
  Mail,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { ChatMessage, useAppStore } from '@/store/appStore';
import { MODEL_REGISTRY } from '@/lib/gemini/models';
import { stripApiKeysFromText } from '@/lib/security/piiGuard';

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-black/10 px-1 py-0.5 font-mono text-[11px] dark:bg-white/12"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function SafeMessageText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13.5px] leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
          return (
            <div key={i} className="flex items-start gap-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D94E1F] dark:bg-[#F06533]" />
              <span>{renderInlineFormatting(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export function MessageStream({ messages }: { messages: ChatMessage[] }) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const supportTicket = useAppStore((s) => s.supportTicket);
  const setSupportTicket = useAppStore((s) => s.setSupportTicket);
  const setModelMode = useAppStore((s) => s.setModelMode);
  const openKeyModal = useAppStore((s) => s.openKeyModal);
  const modelMode = useAppStore((s) => s.modelMode);
  const thinkingLevel = useAppStore((s) => s.thinkingLevel);

  const [copiedTicket, setCopiedTicket] = useState(false);
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [savedTicketId, setSavedTicketId] = useState<string | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, supportTicket]);

  const handleSubmitTicketToDb = async () => {
    if (!supportTicket || submittingTicket) return;
    setSubmittingTicket(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: supportTicket.category,
          summary: stripApiKeysFromText(supportTicket.summary),
          errorCode: supportTicket.errorCode,
          modelMode,
          thinkingLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error?.message || 'Не удалось отправить обращение');
        return;
      }
      setSavedTicketId(data.id);
      toast.success(`Обращение #${data.id} сохранено`, {
        description: 'Диагностика записана без API-ключа.',
      });
    } catch {
      toast.error('Ошибка сети при отправке обращения');
    } finally {
      setSubmittingTicket(false);
    }
  };

  const buildDiagnosticReport = () => {
    if (!supportTicket) return '';
    const report = [
      `БыстроШеф AI — Диагностический отчёт поддержки (без API-ключа)`,
      `Категория: ${supportTicket.category}`,
      `Код ошибки: ${supportTicket.errorCode || 'нет'}`,
      `Время: ${supportTicket.createdAt}`,
      `Режим модели: ${modelMode} (thinking: ${thinkingLevel})`,
      `Описание: ${supportTicket.summary}`,
    ].join('\n');
    return stripApiKeysFromText(report);
  };

  const handleCopyTicket = async () => {
    const report = buildDiagnosticReport();
    try {
      await navigator.clipboard.writeText(report);
      setCopiedTicket(true);
      toast.success('Диагностический отчёт скопирован', {
        description: 'Ваш API-ключ автоматически исключён из отчёта.',
      });
      setTimeout(() => setCopiedTicket(false), 2000);
    } catch {
      // noop
    }
  };

  return (
    <div
      role="log"
      aria-live="polite"
      aria-label="История сообщений AI Support Agent"
      className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4"
    >
      {messages.map((msg) => {
        const isUser = msg.role === 'user';
        return (
          <div
            key={msg.id}
            data-testid={`chat-message-${msg.role}`}
            className={clsx('flex flex-col', isUser ? 'items-end' : 'items-start')}
          >
            <div
              className={clsx(
                'max-w-[88%] rounded-2xl px-3.5 py-2.5',
                isUser
                  ? 'rounded-tr-sm bg-[#171412] text-[#FAF9F7] dark:bg-[#F06533] dark:text-white'
                  : 'rounded-tl-sm bg-[#F4F1EC] text-[#171412] shadow-[inset_0_0_0_1px_rgba(23,20,18,0.05)] dark:bg-[#221F1C] dark:text-[#F5F2EE] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]'
              )}
            >
              {msg.imagePreview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={msg.imagePreview}
                  alt="Фото от пользователя"
                  className="mb-2 max-h-40 rounded-xl object-cover"
                />
              )}

              {msg.toolEvents && msg.toolEvents.length > 0 && (
                <div className="mb-2 space-y-1">
                  {msg.toolEvents.map((te) => (
                    <div
                      key={te.callId}
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-500/12 px-2 py-1 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                    >
                      <Wrench className="h-3 w-3 shrink-0" />
                      <span>{te.summary}</span>
                    </div>
                  ))}
                </div>
              )}

              {msg.text ? (
                <SafeMessageText text={msg.text} />
              ) : (
                !msg.error && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#665E57] dark:text-[#A19990]">
                    <Sparkles className="h-3.5 w-3.5 animate-pulse text-[#D94E1F]" /> Думаю...
                  </span>
                )
              )}

              {msg.error && (
                <div className="mt-2 space-y-2 rounded-xl bg-red-500/10 p-2.5 text-xs text-red-900 shadow-[inset_0_0_0_1px_rgba(239,68,68,0.25)] dark:bg-red-500/15 dark:text-red-200">
                  <div className="flex items-start gap-1.5">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                    <span>{msg.error.message}</span>
                  </div>
                  {msg.error.code === 'GEMINI_QUOTA_EXCEEDED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setModelMode('gemini-3.5-flash-lite');
                        toast.info('Переключено на Gemini 3.5 Flash-Lite');
                      }}
                      className="pressable rounded-lg bg-[#D94E1F] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#BF4116]"
                    >
                      Переключиться на Gemini 3.5 Flash-Lite
                    </button>
                  )}
                  {msg.error.code === 'GEMINI_KEY_INVALID_OR_REVOKED' && (
                    <button
                      type="button"
                      onClick={openKeyModal}
                      className="pressable rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-700"
                    >
                      Обновить ключ
                    </button>
                  )}
                </div>
              )}
            </div>

            {!isUser && msg.resolvedModel && (
              <div className="mt-1 flex flex-wrap items-center gap-1.5 px-1 font-mono text-[10px] font-medium text-[#787068] dark:text-[#8F877E]">
                <span>
                  {MODEL_REGISTRY[msg.resolvedModel].shortLabel}
                  {msg.thinkingLevel ? ` · ${msg.thinkingLevel}` : ''}
                </span>
                {msg.fallbackApplied && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-700 dark:text-sky-300">
                    <Info className="h-2.5 w-2.5" /> Fallback
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Предзаполненная карточка тикета поддержки */}
      {supportTicket && (
        <div
          data-testid="support-ticket-card"
          className="rounded-2xl bg-[#D94E1F]/[0.08] p-3.5 text-xs text-[#171412] shadow-[inset_0_0_0_1px_rgba(217,78,31,0.22)] dark:bg-[#F06533]/14 dark:text-[#F5F2EE]"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-bold text-[#9A3310] dark:text-[#FCA582]">
                Карточка обращения в поддержку
              </span>
              <p className="mt-1 text-[#4A433D] dark:text-[#D1C9C0]">{supportTicket.summary}</p>
              <p className="mt-1 font-mono text-[10px] text-[#665E57] dark:text-[#A19990]">
                Категория: {supportTicket.category}
                {supportTicket.errorCode ? ` · Код: ${supportTicket.errorCode}` : ''} · API-ключ
                исключён
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSupportTicket(null)}
              aria-label="Закрыть тикет"
              className="pressable rounded p-1 text-[#665E57] hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={submittingTicket || Boolean(savedTicketId)}
              onClick={() => void handleSubmitTicketToDb()}
              className="pressable inline-flex items-center gap-1 rounded-lg bg-[#D94E1F] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#BF4116] disabled:opacity-65 dark:bg-[#F06533]"
            >
              {savedTicketId
                ? `Отправлено (${savedTicketId})`
                : submittingTicket
                  ? 'Отправка...'
                  : 'Отправить тикет'}
            </button>
            <button
              type="button"
              onClick={handleCopyTicket}
              className="pressable inline-flex items-center gap-1 rounded-lg bg-[#171412] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#2B2623] dark:bg-[#F5F2EE] dark:text-[#171412]"
            >
              {copiedTicket ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedTicket ? 'Скопировано' : 'Скопировать отчёт'}
            </button>
            <a
              href={`mailto:support@bystroshef.example.com?subject=${encodeURIComponent(
                `[БыстроШеф AI] ${supportTicket.category}`
              )}&body=${encodeURIComponent(buildDiagnosticReport())}`}
              className="pressable surface-hairline inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#171412] hover:bg-[#F4F1EC] dark:bg-[#1F1C19] dark:text-[#F5F2EE]"
            >
              <Mail className="h-3 w-3" /> Открыть почту
            </a>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
