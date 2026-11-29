'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import {
  AlertTriangle,
  Bot,
  KeyRound,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { UploadedImageState, useAppStore } from '@/store/appStore';
import { detectApiKeyLeak } from '@/lib/security/piiGuard';
import { ModelSelector } from './ModelSelector';
import { ThinkingSelector } from './ThinkingSelector';
import { PhotoUploader } from './PhotoUploader';
import { MessageStream } from './MessageStream';
import { DietTagId, EquipmentId } from '@/lib/data/demoRecipes';
import { GeminiModelId, ThinkingLevel } from '@/lib/gemini/models';

const QUICK_PROMPTS = [
  'Как получить новый AQ.-ключ?',
  'Чем заменить сыр в шакшуке?',
  'У меня аллергия на глютен — подбери ужин',
];

function nowTimestamp(): number {
  return new Date().getTime();
}

export function AgentWidget() {
  const isAgentOpen = useAppStore((s) => s.isAgentOpen);
  const openAgent = useAppStore((s) => s.openAgent);
  const closeAgent = useAppStore((s) => s.closeAgent);
  const messages = useAppStore((s) => s.messages);
  const isAgentStreaming = useAppStore((s) => s.isAgentStreaming);
  const input = useAppStore((s) => s.agentDraftPrompt);
  const setInput = useAppStore((s) => s.setAgentDraftPrompt);
  const apiKey = useAppStore((s) => s.apiKey);
  const openKeyModal = useAppStore((s) => s.openKeyModal);
  const modelMode = useAppStore((s) => s.modelMode);
  const thinkingLevel = useAppStore((s) => s.thinkingLevel);
  const sessionTokenUsage = useAppStore((s) => s.sessionTokenUsage);
  const selectedRecipeId = useAppStore((s) => s.selectedRecipeId);
  const recipes = useAppStore((s) => s.recipes);
  const filters = useAppStore((s) => s.filters);

  const appendMessage = useAppStore((s) => s.appendMessage);
  const updateMessage = useAppStore((s) => s.updateMessage);
  const setAgentStreaming = useAppStore((s) => s.setAgentStreaming);
  const clearMessages = useAppStore((s) => s.clearMessages);
  const addTokenUsage = useAppStore((s) => s.addTokenUsage);
  const setFilters = useAppStore((s) => s.setFilters);
  const generateRecipes = useAppStore((s) => s.generateRecipes);
  const scaleRecipeServings = useAppStore((s) => s.scaleRecipeServings);
  const applyIngredientSubstitution = useAppStore((s) => s.applyIngredientSubstitution);
  const setSupportTicket = useAppStore((s) => s.setSupportTicket);
  const setKeyStatus = useAppStore((s) => s.setKeyStatus);

  const [attachedImage, setAttachedImage] = useState<UploadedImageState | null>(null);
  const [inputWarning, setInputWarning] = useState<string | null>(null);

  const activeRecipe = recipes.find((r) => r.id === selectedRecipeId) ?? null;

  const executeClientTool = (
    callId: string,
    name: string,
    args: Record<string, unknown>
  ): string => {
    if (name === 'filter_quick_recipes') {
      const ingredients = Array.isArray(args.ingredients)
        ? args.ingredients.filter((x): x is string => typeof x === 'string')
        : [];
      const maxTimeMinutes =
        typeof args.maxTimeMinutes === 'number'
          ? Math.max(5, Math.min(30, args.maxTimeMinutes))
          : filters.maxTimeMinutes;
      const dietTags = Array.isArray(args.dietTags)
        ? (args.dietTags as DietTagId[])
        : filters.dietTags;
      const equipment = Array.isArray(args.equipment)
        ? (args.equipment as EquipmentId[])
        : filters.equipment;

      setFilters({ ingredients, maxTimeMinutes, dietTags, equipment });
      document.getElementById('recipes-section')?.scrollIntoView({ behavior: 'smooth' });
      void generateRecipes();
      return `Обновлены фильтры (${ingredients.join(', ') || 'по параметрам'}) и запущен подбор`;
    }

    if (name === 'scale_recipe_servings') {
      const recipeId =
        typeof args.recipeId === 'string' && args.recipeId
          ? args.recipeId
          : activeRecipe?.id || recipes[0]?.id;
      const targetServings =
        typeof args.targetServings === 'number' ? args.targetServings : 2;
      if (recipeId) {
        scaleRecipeServings(recipeId, targetServings);
        return `Порции рецепта пересчитаны на ${targetServings}`;
      }
      return 'Не найден активный рецепт для пересчёта порций';
    }

    if (name === 'substitute_ingredient') {
      const recipeId =
        typeof args.recipeId === 'string' && args.recipeId
          ? args.recipeId
          : activeRecipe?.id || recipes[0]?.id;
      const orig = String(args.originalIngredient || '');
      const repl = String(args.replacement || '');
      const ratio = String(args.ratioNote || '1:1');
      if (recipeId && orig && repl) {
        applyIngredientSubstitution(recipeId, orig, repl, ratio);
        return `Замена в чек-листе: ${orig} → ${repl}`;
      }
      return `Предложена замена: ${orig} → ${repl}`;
    }

    if (name === 'create_support_ticket') {
      const category = (['key_issue', 'recipe_bug', 'ui_bug', 'other'].includes(
        String(args.category)
      )
        ? args.category
        : 'other') as 'key_issue' | 'recipe_bug' | 'ui_bug' | 'other';
      setSupportTicket({
        category,
        summary: String(args.summary || 'Обращение пользователя'),
        errorCode: typeof args.errorCode === 'string' ? args.errorCode : undefined,
        createdAt: new Date().toLocaleString('ru-RU'),
      });
      return 'Открыта карточка тикета поддержки (без API-ключа)';
    }

    return `Выполнен инструмент: ${name} (${callId})`;
  };

  const handleSend = async (overrideText?: string) => {
    const textToSend = (overrideText ?? input).trim();
    if ((!textToSend && !attachedImage) || isAgentStreaming) return;

    const leakCheck = detectApiKeyLeak(textToSend);
    if (leakCheck.hasLeak) {
      setInputWarning(leakCheck.warningMessage ?? 'Не отправляйте API-ключ в чат.');
      return;
    }

    setInputWarning(null);

    if (!apiKey) {
      openKeyModal();
      return;
    }

    const userMsgId = `msg_u_${crypto.randomUUID()}`;
    const modelMsgId = `msg_m_${crypto.randomUUID()}`;
    const currentImage = attachedImage;
    const ts = nowTimestamp();

    const historyForApi = messages
      .filter((m) => m.id !== 'msg_welcome' && !m.error && m.text.trim().length > 0)
      .map((m) => ({
        role: m.role,
        text: m.text,
      }));

    historyForApi.push({
      role: 'user' as const,
      text: textToSend || 'Посмотри на приложенное фото продуктов и помоги.',
    });

    appendMessage({
      id: userMsgId,
      role: 'user',
      text: textToSend || 'Фото продуктов',
      imagePreview: currentImage?.previewDataUrl,
      createdAt: ts,
    });

    appendMessage({
      id: modelMsgId,
      role: 'model',
      text: '',
      toolEvents: [],
      createdAt: ts + 1,
    });

    setInput('');
    setAttachedImage(null);
    setAgentStreaming(true);

    try {
      const apiMessages = historyForApi.map((item, idx) => {
        if (idx === historyForApi.length - 1 && currentImage) {
          return {
            ...item,
            image: {
              mimeType: currentImage.mimeType,
              base64Data: currentImage.base64Data,
            },
          };
        }
        return item;
      });

      const response = await fetch('/api/agent/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Gemini-Key': apiKey,
          'X-Request-Id': crypto.randomUUID(),
        },
        body: JSON.stringify({
          messages: apiMessages,
          modelMode,
          thinkingLevel,
          activeContext: {
            activeRecipeId: activeRecipe?.id,
            activeRecipeSnapshot: activeRecipe ?? undefined,
            currentFilters: {
              ingredients: filters.ingredients,
              maxTimeMinutes: filters.maxTimeMinutes,
              dietTags: filters.dietTags,
              allergies: filters.allergies,
            },
          },
        }),
      });

      if (!response.ok || !response.body) {
        const errData = await response.json().catch(() => ({}));
        const err = errData?.error ?? {};
        if (err.code === 'GEMINI_KEY_INVALID_OR_REVOKED') {
          setKeyStatus('error');
        }
        updateMessage(modelMsgId, (prev) => ({
          ...prev,
          error: {
            code: err.code || 'STREAM_ERROR',
            message: err.message || 'Не удалось связаться с AI Support Agent.',
            suggestedModel: err.suggestedModel,
          },
        }));
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const processBlock = (rawBlock: string) => {
        const lines = rawBlock.split('\n');
        let eventName = 'message';
        const dataLines: string[] = [];

        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim());
          }
        }

        if (dataLines.length === 0) return;
        let payload: Record<string, unknown>;
        try {
          payload = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
        } catch {
          return;
        }

        if (eventName === 'meta') {
          updateMessage(modelMsgId, (prev) => ({
            ...prev,
            resolvedModel: payload.resolvedModel as GeminiModelId | undefined,
            thinkingLevel: payload.thinkingLevel as ThinkingLevel | undefined,
            fallbackApplied: Boolean(payload.fallbackApplied),
          }));
        } else if (eventName === 'delta') {
          const chunk = typeof payload.text === 'string' ? payload.text : '';
          if (chunk) {
            updateMessage(modelMsgId, (prev) => ({
              ...prev,
              text: prev.text + chunk,
            }));
          }
        } else if (eventName === 'tool_result') {
          const callId = String(payload.callId || `sr_${crypto.randomUUID()}`);
          const name = String(payload.name || 'search_knowledge_base');
          const summary = String(payload.summary || 'Поиск в базе знаний выполнен');
          updateMessage(modelMsgId, (prev) => ({
            ...prev,
            toolEvents: [
              ...(prev.toolEvents ?? []),
              { callId, name, status: 'server_result', summary },
            ],
          }));
        } else if (eventName === 'tool_call') {
          const callId = String(payload.callId || `tc_${crypto.randomUUID()}`);
          const name = String(payload.name || '');
          const args =
            payload.args && typeof payload.args === 'object'
              ? (payload.args as Record<string, unknown>)
              : {};
          const summary = executeClientTool(callId, name, args);
          updateMessage(modelMsgId, (prev) => ({
            ...prev,
            toolEvents: [
              ...(prev.toolEvents ?? []),
              { callId, name, status: 'executed', summary },
            ],
          }));
        } else if (eventName === 'usage') {
          addTokenUsage(
            Number(payload.inputTokens || 0),
            Number(payload.outputTokens || 0)
          );
        } else if (eventName === 'error') {
          const code = String(payload.code || 'STREAM_ERROR');
          if (code === 'GEMINI_KEY_INVALID_OR_REVOKED') {
            setKeyStatus('error');
          }
          updateMessage(modelMsgId, (prev) => ({
            ...prev,
            error: {
              code,
              message: String(payload.message || 'Ошибка потокового ответа.'),
              suggestedModel: payload.suggestedModel as GeminiModelId | undefined,
            },
          }));
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';
        for (const part of parts) {
          if (part.trim()) processBlock(part);
        }
      }

      if (buffer.trim()) {
        processBlock(buffer);
      }
    } catch {
      updateMessage(modelMsgId, (prev) => ({
        ...prev,
        error: {
          code: 'NETWORK_ERROR',
          message: 'Соединение прервано. Проверьте сеть и попробуйте ещё раз.',
        },
      }));
    } finally {
      setAgentStreaming(false);
    }
  };

  return (
    <AnimatePresence mode="popLayout">
      {!isAgentOpen ? (
        <motion.button
          key="agent-fab"
          type="button"
          onClick={() => openAgent()}
          data-testid="agent-fab-button"
          aria-label="Открыть AI Support Agent"
          initial={{ opacity: 0, scale: 0.94, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 4 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          className="pressable fixed bottom-5 right-5 z-50 inline-flex items-center gap-2.5 rounded-full bg-gradient-to-b from-[#E55825] to-[#C94417] px-5 py-3.5 text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_10px_28px_-4px_rgba(217,78,31,0.48)] hover:from-[#EB612E] hover:to-[#D4491A]"
        >
          <Bot className="h-5 w-5" />
          <span>AI Support Agent</span>
        </motion.button>
      ) : (
        <motion.aside
          key="agent-panel"
          data-testid="agent-widget-panel"
          aria-label="Чат AI Support Agent"
          initial={{ opacity: 0, scale: 0.95, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
          style={{ transformOrigin: 'bottom right' }}
          className="surface-raised fixed inset-0 z-50 flex flex-col sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[640px] sm:max-h-[85vh] sm:w-[430px] sm:rounded-[26px]"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-2 border-b border-[#171412]/[0.07] px-4 py-3.5 dark:border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#E85D2A] to-[#C84316] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold tracking-[-0.015em] text-[#171412] dark:text-[#F5F2EE]">
                  AI Support Agent
                </h2>
                <p className="text-[11px] text-[#665E57] dark:text-[#A19990]">
                  Поддержка AQ. + Кулинарный су-шеф
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearMessages}
                aria-label="Очистить историю чата"
                title="Очистить чат"
                className="pressable rounded-lg p-1.5 text-[#665E57] hover:bg-[#F4F1EC] hover:text-[#171412] dark:text-[#A19990] dark:hover:bg-[#24201D] dark:hover:text-[#F5F2EE]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={closeAgent}
                aria-label="Свернуть чат"
                className="pressable rounded-lg p-1.5 text-[#665E57] hover:bg-[#F4F1EC] hover:text-[#171412] dark:text-[#A19990] dark:hover:bg-[#24201D] dark:hover:text-[#F5F2EE]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Model & Thinking controls + Token transparency (tabular-nums) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#171412]/[0.06] bg-[#FAF9F7] px-4 py-2 dark:border-white/[0.07] dark:bg-[#11100E]">
            <div className="flex items-center gap-2">
              <ModelSelector />
              <ThinkingSelector />
            </div>
            <span
              className="font-mono text-[10px] font-semibold tabular-nums text-[#665E57] dark:text-[#A19990]"
              title="Расход токенов в текущей сессии BYOK"
            >
              {sessionTokenUsage.input + sessionTokenUsage.output > 0
                ? `Σ ${sessionTokenUsage.input}↑ / ${sessionTokenUsage.output}↓ tok`
                : 'BYOK · 0 tok'}
            </span>
          </div>

          {/* Активный контекст рецепта */}
          {activeRecipe && (
            <div className="flex items-center justify-between gap-2 border-b border-[#D94E1F]/15 bg-[#D94E1F]/[0.07] px-4 py-1.5 text-xs text-[#9A3310] dark:bg-[#F06533]/12 dark:text-[#FCA582]">
              <span className="flex items-center gap-1.5 truncate">
                <UtensilsCrossed className="h-3.5 w-3.5 shrink-0 text-[#D94E1F] dark:text-[#F06533]" />
                <span className="truncate">
                  Контекст: <strong>{activeRecipe.title}</strong> ({activeRecipe.servings} порц.)
                </span>
              </span>
            </div>
          )}

          {/* Если ключ не подключён — мягкий баннер */}
          {!apiKey && (
            <div className="flex items-center justify-between gap-2 border-b border-[#171412]/[0.06] bg-[#F4F1EC] px-4 py-2 text-xs dark:border-white/[0.07] dark:bg-[#1F1C19]">
              <span className="text-[#4A433D] dark:text-[#C8C0B7]">
                Для чата подключите <code className="font-mono font-bold">AQ.</code>-ключ
              </span>
              <button
                type="button"
                onClick={openKeyModal}
                className="pressable inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#D94E1F] px-2.5 py-1 font-bold text-white hover:bg-[#BF4116]"
              >
                <KeyRound className="h-3 w-3" /> Подключить
              </button>
            </div>
          )}

          {/* Сообщения */}
          <MessageStream messages={messages} />

          {/* Быстрые подсказки */}
          {messages.length <= 1 && (
            <div className="flex flex-wrap gap-1.5 px-4 pb-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void handleSend(q)}
                  className="pressable surface-hairline rounded-full bg-[#FAF9F7] px-2.5 py-1 text-[11px] font-semibold text-[#4A433D] hover:bg-[#F4F1EC] hover:text-[#171412] dark:bg-[#1F1C19] dark:text-[#C8C0B7]"
                >
                  <Sparkles className="mr-1 inline h-3 w-3 text-[#D94E1F] dark:text-[#F06533]" />
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Предупреждение PII Guard */}
          {inputWarning && (
            <div
              role="alert"
              data-testid="pii-guard-warning"
              className="mx-3 mb-2 flex items-start gap-2 rounded-xl bg-red-500/10 px-3 py-2 text-xs font-medium text-red-900 shadow-[inset_0_0_0_1px_rgba(239,68,68,0.28)] dark:bg-red-500/15 dark:text-red-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{inputWarning}</span>
            </div>
          )}

          {/* Поле ввода */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="flex items-end gap-2 border-t border-[#171412]/[0.07] p-3 dark:border-white/[0.08]"
          >
            <PhotoUploader
              image={attachedImage}
              onChange={setAttachedImage}
              onError={setInputWarning}
              disabled={isAgentStreaming}
            />

            <textarea
              data-testid="agent-chat-input"
              rows={1}
              value={input}
              onChange={(e) => {
                const val = e.target.value;
                setInput(val);
                const leak = detectApiKeyLeak(val);
                if (leak.hasLeak) {
                  setInputWarning(leak.warningMessage ?? null);
                } else if (inputWarning) {
                  setInputWarning(null);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="Спросите про рецепт, замену или AQ.-ключ..."
              className={clsx(
                'max-h-28 min-h-[38px] flex-1 resize-none rounded-xl bg-[#F4F1EC] px-3 py-2 text-sm text-[#171412] outline-none transition-[box-shadow,background-color] duration-150 dark:bg-[#11100E] dark:text-[#F5F2EE]',
                inputWarning
                  ? 'shadow-[inset_0_0_0_1.5px_#EF4444]'
                  : 'shadow-[inset_0_0_0_1px_rgba(23,20,18,0.08)] focus:bg-white focus:shadow-[inset_0_0_0_1.5px_#D94E1F] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] dark:focus:bg-[#171513] dark:focus:shadow-[inset_0_0_0_1.5px_#F06533]'
              )}
            />

            <button
              type="submit"
              data-testid="agent-send-button"
              disabled={isAgentStreaming || (!input.trim() && !attachedImage)}
              aria-label="Отправить сообщение"
              className="pressable flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D94E1F] text-white shadow-[0_2px_6px_rgba(217,78,31,0.3)] hover:bg-[#BF4116] disabled:opacity-45 dark:bg-[#F06533]"
            >
              {isAgentStreaming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
