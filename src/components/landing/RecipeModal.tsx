'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import clsx from 'clsx';
import {
  AlertTriangle,
  CheckSquare,
  Clock,
  Flame,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { Recipe } from '@/lib/data/demoRecipes';
import {
  formatTimerSeconds,
  playTimerChime,
  scaleAmountString,
} from '@/lib/recipeScaling';
import { useFocusTrap } from '@/lib/useFocusTrap';

interface TimerState {
  remaining: number;
  running: boolean;
  finished: boolean;
}

function buildInitialTimers(recipe: Recipe): Record<number, TimerState> {
  const initial: Record<number, TimerState> = {};
  for (const step of recipe.steps) {
    if (step.timerSeconds && step.timerSeconds > 0) {
      initial[step.stepNumber] = {
        remaining: step.timerSeconds,
        running: false,
        finished: false,
      };
    }
  }
  return initial;
}

function buildInitialChecked(recipe: Recipe): Record<string, boolean> {
  const initial: Record<string, boolean> = {};
  recipe.ingredients.forEach((ing, idx) => {
    initial[`${recipe.id}_${idx}`] = ing.inUserPantry;
  });
  return initial;
}

function RecipeModalContent({
  recipe,
  onClose,
}: {
  recipe: Recipe;
  onClose: () => void;
}) {
  const scaleRecipeServings = useAppStore((s) => s.scaleRecipeServings);
  const openAgent = useAppStore((s) => s.openAgent);

  const [baseServings] = useState<number>(() => recipe.servings);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>(() =>
    buildInitialChecked(recipe)
  );
  const [timers, setTimers] = useState<Record<number, TimerState>>(() =>
    buildInitialTimers(recipe)
  );

  const modalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(true, modalRef, onClose);

  // Тик активных таймеров раз в секунду + мультимодальная гармония (звук + Sonner в один кадр)
  useEffect(() => {
    const hasRunning = Object.values(timers).some((t) => t.running);
    if (!hasRunning) return;

    const interval = setInterval(() => {
      setTimers((prev) => {
        const next = { ...prev };
        let finishedStep: number | null = null;
        for (const key of Object.keys(next)) {
          const stepNum = Number(key);
          const item = next[stepNum];
          if (item.running) {
            if (item.remaining <= 1) {
              next[stepNum] = { remaining: 0, running: false, finished: true };
              finishedStep = stepNum;
            } else {
              next[stepNum] = { ...item, remaining: item.remaining - 1 };
            }
          }
        }
        if (finishedStep !== null) {
          playTimerChime();
          toast.success(`Таймер шага ${finishedStep} завершён!`, {
            description: recipe.title,
          });
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timers, recipe.title]);

  const pantryIngredients = recipe.ingredients
    .map((ing, idx) => ({ ing, idx }))
    .filter((item) => item.ing.inUserPantry);
  const buyOrReplaceIngredients = recipe.ingredients
    .map((ing, idx) => ({ ing, idx }))
    .filter((item) => !item.ing.inUserPantry);

  const toggleTimer = (stepNumber: number) => {
    setTimers((prev) => {
      const curr = prev[stepNumber];
      if (!curr) return prev;
      return {
        ...prev,
        [stepNumber]: {
          ...curr,
          running: !curr.running,
          finished: false,
        },
      };
    });
  };

  const resetTimer = (stepNumber: number, originalSeconds: number) => {
    setTimers((prev) => ({
      ...prev,
      [stepNumber]: {
        remaining: originalSeconds,
        running: false,
        finished: false,
      },
    }));
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E0D0C]/60 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        ref={modalRef}
        tabIndex={-1}
        data-testid="recipe-modal"
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 4 }}
        transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
        style={{ transformOrigin: 'center' }}
        className="surface-raised flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] outline-none"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#171412]/[0.07] px-6 py-5 dark:border-white/[0.08]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tabular-nums">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#D94E1F]/12 px-2.5 py-0.5 text-[#C84316] dark:bg-[#F06533]/20 dark:text-[#FA7B4D]">
                <Clock className="h-3.5 w-3.5" /> {recipe.totalTimeMinutes} мин (подготовка{' '}
                {recipe.prepTimeMinutes} м + готовка {recipe.cookTimeMinutes} м)
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F1EC] px-2.5 py-0.5 text-[#4A433D] dark:bg-[#24201D] dark:text-[#C8C0B7]">
                <Flame className="h-3.5 w-3.5 text-[#D94E1F]" /> {recipe.caloriesPerServing} ккал /
                порц.
              </span>
            </div>
            <h2
              id="recipe-modal-title"
              className="mt-2.5 text-xl font-extrabold tracking-[-0.02em] text-[#171412] sm:text-2xl dark:text-[#F5F2EE]"
            >
              {recipe.title}
            </h2>
            <p className="mt-1 text-sm text-[#665E57] dark:text-[#A19990]">{recipe.summary}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть рецепт"
            className="pressable rounded-xl p-2 text-[#665E57] hover:bg-[#F4F1EC] hover:text-[#171412] dark:text-[#A19990] dark:hover:bg-[#24201D] dark:hover:text-[#F5F2EE]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Пересчёт порций + кнопка AI Support Agent */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F4F1EC] p-4 dark:bg-[#11100E]">
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4 text-[#D94E1F] dark:text-[#F06533]" />
              <span className="text-sm font-bold text-[#171412] dark:text-[#F5F2EE]">Порции:</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="servings-decrease"
                  onClick={() => scaleRecipeServings(recipe.id, Math.max(1, recipe.servings - 1))}
                  aria-label="Уменьшить количество порций"
                  className="pressable surface-hairline flex h-8 w-8 items-center justify-center rounded-lg bg-white font-bold text-[#171412] hover:bg-[#FAF9F7] dark:bg-[#1F1C19] dark:text-[#F5F2EE]"
                >
                  −
                </button>
                <span
                  data-testid="servings-count"
                  className="min-w-[26px] text-center text-base font-extrabold tabular-nums text-[#171412] dark:text-[#F5F2EE]"
                >
                  {recipe.servings}
                </span>
                <button
                  type="button"
                  data-testid="servings-increase"
                  onClick={() => scaleRecipeServings(recipe.id, Math.min(12, recipe.servings + 1))}
                  aria-label="Увеличить количество порций"
                  className="pressable surface-hairline flex h-8 w-8 items-center justify-center rounded-lg bg-white font-bold text-[#171412] hover:bg-[#FAF9F7] dark:bg-[#1F1C19] dark:text-[#F5F2EE]"
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              data-testid="adapt-with-agent-button"
              onClick={() => {
                openAgent(`Помоги адаптировать рецепт «${recipe.title}»: чем можно заменить `);
              }}
              className="pressable inline-flex items-center gap-2 rounded-xl bg-[#171412] px-4 py-2 text-xs font-bold text-[#FAF9F7] shadow-xs hover:bg-[#D94E1F] dark:bg-[#F5F2EE] dark:text-[#171412] dark:hover:bg-[#F06533] dark:hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Адаптировать с AI Support Agent
            </button>
          </div>

          {/* Предупреждение об аллергенах */}
          {recipe.allergensWarning.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-amber-500/10 px-4 py-3 text-xs text-amber-950 shadow-[inset_0_0_0_1px_rgba(245,158,11,0.25)] dark:bg-amber-500/15 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <strong>Аллергены:</strong> {recipe.allergensWarning.join(', ')}. При наличии
                аллергии обязательно проверяйте состав магазинных соусов и полуфабрикатов.
              </div>
            </div>
          )}

          {/* Чек-лист ингредиентов */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-emerald-500/[0.07] p-4 shadow-[inset_0_0_0_1px_rgba(16,185,129,0.2)] dark:bg-emerald-500/10">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.06em] text-emerald-800 dark:text-emerald-300">
                Есть у вас ({pantryIngredients.length})
              </h3>
              <ul className="mt-3 space-y-2">
                {pantryIngredients.map(({ ing, idx }) => {
                  const key = `${recipe.id}_${idx}`;
                  const checked = Boolean(checkedIngredients[key]);
                  const scaledAmount = scaleAmountString(ing.amount, baseServings, recipe.servings);
                  return (
                    <li key={key} className="text-sm">
                      <button
                        type="button"
                        onClick={() =>
                          setCheckedIngredients((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className="pressable flex w-full items-start gap-2 text-left"
                      >
                        {checked ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#8A8178]" />
                        )}
                        <span className={clsx('transition-opacity duration-150', checked && 'line-through opacity-60')}>
                          <strong className="font-semibold text-[#171412] dark:text-[#F5F2EE]">
                            {ing.name}
                          </strong>{' '}
                          <span
                            data-testid={`ingredient-amount-${idx}`}
                            className="tabular-nums text-[#665E57] dark:text-[#A19990]"
                          >
                            — {scaledAmount}
                          </span>
                        </span>
                      </button>
                      {ing.substitutedNote && (
                        <p className="mt-1 ml-6 rounded-lg bg-[#D94E1F]/12 px-2 py-1 text-xs font-semibold text-[#9A3310] dark:bg-[#F06533]/20 dark:text-[#FCA582]">
                          {ing.substitutedNote}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="rounded-2xl bg-[#F4F1EC]/85 p-4 shadow-[inset_0_0_0_1px_rgba(23,20,18,0.06)] dark:bg-[#11100E] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#665E57] dark:text-[#A19990]">
                Докупить или заменить ({buyOrReplaceIngredients.length})
              </h3>
              {buyOrReplaceIngredients.length === 0 ? (
                <p className="mt-3 text-xs text-[#665E57]">Все продукты уже есть у вас!</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {buyOrReplaceIngredients.map(({ ing, idx }) => {
                    const key = `${recipe.id}_${idx}`;
                    const checked = Boolean(checkedIngredients[key]);
                    const scaledAmount = scaleAmountString(
                      ing.amount,
                      baseServings,
                      recipe.servings
                    );
                    return (
                      <li key={key} className="text-sm">
                        <button
                          type="button"
                          onClick={() =>
                            setCheckedIngredients((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          className="pressable flex w-full items-start gap-2 text-left"
                        >
                          {checked ? (
                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#D94E1F]" />
                          ) : (
                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-[#8A8178]" />
                          )}
                          <span className={clsx('transition-opacity duration-150', checked && 'line-through opacity-60')}>
                            <strong className="font-semibold text-[#171412] dark:text-[#F5F2EE]">
                              {ing.name}
                            </strong>{' '}
                            <span className="tabular-nums text-[#665E57] dark:text-[#A19990]">
                              — {scaledAmount}
                            </span>
                          </span>
                        </button>
                        {ing.substitutedNote && (
                          <p className="mt-1 ml-6 rounded-lg bg-[#D94E1F]/12 px-2 py-1 text-xs font-semibold text-[#9A3310] dark:bg-[#F06533]/20 dark:text-[#FCA582]">
                            {ing.substitutedNote}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Пошаговые инструкции + интерактивные таймеры (tabular-nums) */}
          <div>
            <h3 className="text-base font-extrabold tracking-[-0.015em] text-[#171412] dark:text-[#F5F2EE]">
              Пошаговое приготовление
            </h3>
            <ol className="mt-3 space-y-3">
              {recipe.steps.map((step) => {
                const timer = timers[step.stepNumber];
                return (
                  <li
                    key={step.stepNumber}
                    className="rounded-2xl bg-[#FAF9F7] p-4 shadow-[inset_0_0_0_1px_rgba(23,20,18,0.06)] dark:bg-[#11100E] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#D94E1F]/12 font-mono text-xs font-extrabold tabular-nums text-[#D94E1F] dark:bg-[#F06533]/20 dark:text-[#F06533]">
                        {step.stepNumber}
                      </span>
                      <div className="flex-1">
                        <p className="text-sm leading-relaxed text-[#171412] dark:text-[#E5DFD8]">
                          {step.instruction}
                        </p>

                        {step.timerSeconds && timer && (
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span
                              data-testid={`step-timer-display-${step.stepNumber}`}
                              className={clsx(
                                'inline-flex items-center gap-1.5 rounded-xl px-3 py-1 font-mono text-sm font-bold tabular-nums transition-colors duration-150',
                                timer.finished
                                  ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                  : timer.running
                                    ? 'bg-[#D94E1F] text-white'
                                    : 'bg-[#F4F1EC] text-[#171412] dark:bg-[#24201D] dark:text-[#F5F2EE]'
                              )}
                            >
                              <Timer className="h-3.5 w-3.5" />
                              {timer.finished ? 'Готово!' : formatTimerSeconds(timer.remaining)}
                            </span>

                            <button
                              type="button"
                              data-testid={`step-timer-toggle-${step.stepNumber}`}
                              onClick={() => toggleTimer(step.stepNumber)}
                              disabled={timer.remaining === 0}
                              className="pressable surface-hairline inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1 text-xs font-semibold text-[#171412] hover:bg-[#F4F1EC] disabled:opacity-50 dark:bg-[#1F1C19] dark:text-[#F5F2EE]"
                            >
                              {timer.running ? (
                                <>
                                  <Pause className="h-3.5 w-3.5" /> Пауза
                                </>
                              ) : (
                                <>
                                  <Play className="h-3.5 w-3.5" /> Старт
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => resetTimer(step.stepNumber, step.timerSeconds!)}
                              aria-label="Сбросить таймер"
                              className="pressable inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-medium text-[#665E57] hover:bg-[#F4F1EC] hover:text-[#171412] dark:text-[#A19990] dark:hover:bg-[#24201D]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" /> Сброс
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Совет шефа */}
          <div className="flex items-start gap-3 rounded-2xl bg-[#D94E1F]/[0.07] p-4 shadow-[inset_0_0_0_1px_rgba(217,78,31,0.16)] dark:bg-[#F06533]/12">
            <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-[#D94E1F] dark:text-[#F06533]" />
            <div className="text-sm text-[#171412] dark:text-[#E5DFD8]">
              <strong className="font-bold">Совет шефа: </strong>
              {recipe.quickTip}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function RecipeModal() {
  const selectedRecipeId = useAppStore((s) => s.selectedRecipeId);
  const recipes = useAppStore((s) => s.recipes);
  const setSelectedRecipeId = useAppStore((s) => s.setSelectedRecipeId);

  const recipe = recipes.find((r) => r.id === selectedRecipeId) ?? null;

  return (
    <AnimatePresence>
      {recipe && (
        <RecipeModalContent
          key={recipe.id}
          recipe={recipe}
          onClose={() => setSelectedRecipeId(null)}
        />
      )}
    </AnimatePresence>
  );
}
