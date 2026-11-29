'use client';

import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Flame,
  Info,
  Sparkles,
  Users,
  Utensils,
} from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { DIET_TAG_LABELS } from '@/lib/data/demoRecipes';
import { MODEL_REGISTRY } from '@/lib/gemini/models';
import { RU_FORMS, pluralizeRu } from '@/lib/formatRu';

export function RecipeGrid() {
  const recipes = useAppStore((s) => s.recipes);
  const isDemoData = useAppStore((s) => s.isDemoData);
  const isGeneratingRecipes = useAppStore((s) => s.isGeneratingRecipes);
  const lastRecipeMeta = useAppStore((s) => s.lastRecipeMeta);
  const detectedPhotoIngredients = useAppStore((s) => s.detectedPhotoIngredients);
  const setSelectedRecipeId = useAppStore((s) => s.setSelectedRecipeId);
  const openKeyModal = useAppStore((s) => s.openKeyModal);

  return (
    <section id="recipes-section" className="py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="heading-section text-2xl font-extrabold text-[#171412] sm:text-[32px] dark:text-[#F5F2EE]">
                {isDemoData ? 'Попробуйте прямо сейчас' : 'Подобранные для вас рецепты'}
              </h2>
              {isDemoData ? (
                <span className="surface-hairline rounded-full bg-[#F4F1EC] px-3 py-1 text-[11px] font-bold text-[#665E57] dark:bg-[#1F1C19] dark:text-[#C8C0B7]">
                  Демо-примеры · без ключа
                </span>
              ) : (
                lastRecipeMeta && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                    <Sparkles className="h-3 w-3" />
                    {MODEL_REGISTRY[lastRecipeMeta.resolvedModel].shortLabel} ·{' '}
                    {lastRecipeMeta.thinkingLevel}
                  </span>
                )
              )}
            </div>
            <p className="body-readable mt-2 text-sm text-[#665E57] dark:text-[#A19990]">
              {isDemoData
                ? 'Откройте любую карточку: масштабируйте порции, отмечайте продукты и запускайте встроенные кухонные таймеры.'
                : 'Откройте карточку рецепта, чтобы запустить таймеры или адаптировать блюдо с AI Support Agent.'}
            </p>
          </div>

          {isDemoData && (
            <button
              type="button"
              onClick={openKeyModal}
              className="pressable inline-flex items-center gap-1 text-sm font-semibold text-[#D94E1F] hover:text-[#BF4116] dark:text-[#F06533]"
            >
              <span>Подключить AQ.-ключ для своих рецептов</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Уведомление о fallback */}
        {lastRecipeMeta?.fallbackApplied && (
          <div className="mt-5 flex items-center gap-2.5 rounded-2xl bg-sky-500/10 px-4 py-3 text-xs text-sky-900 shadow-[inset_0_0_0_1px_rgba(14,165,233,0.22)] dark:bg-sky-500/15 dark:text-sky-200">
            <Info className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
            <span>
              Высокая нагрузка на Gemini 3.8 Flash — запрос выполнен на резервной модели{' '}
              <strong>{MODEL_REGISTRY[lastRecipeMeta.resolvedModel].label}</strong> с сохранением
              контекста.
            </span>
          </div>
        )}

        {/* Распознанные продукты с фото */}
        {detectedPhotoIngredients.length > 0 && (
          <div className="surface-card mt-5 flex flex-wrap items-center gap-2 rounded-2xl px-4 py-3 text-xs">
            <span className="font-bold text-[#171412] dark:text-[#F5F2EE]">
              Распознано на фото:
            </span>
            {detectedPhotoIngredients.map((item) => (
              <span
                key={item}
                className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
              >
                {item}
              </span>
            ))}
          </div>
        )}

        {/* Скелетон загрузки */}
        {isGeneratingRecipes ? (
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="surface-card animate-pulse-soft rounded-[24px] p-6"
              >
                <div className="h-6 w-24 rounded-full bg-[#F4F1EC] dark:bg-[#26221F]" />
                <div className="mt-4 h-6 w-4/5 rounded-lg bg-[#F4F1EC] dark:bg-[#26221F]" />
                <div className="mt-2.5 h-4 w-full rounded bg-[#F4F1EC]/80 dark:bg-[#26221F]/70" />
                <div className="mt-6 h-2 w-full rounded-full bg-[#F4F1EC] dark:bg-[#26221F]" />
                <div className="mt-6 h-10 w-full rounded-2xl bg-[#F4F1EC] dark:bg-[#26221F]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {recipes.map((recipe) => {
              const pantryCount = recipe.ingredients.filter((i) => i.inUserPantry).length;
              const pantryPercent = Math.round(
                (pantryCount / Math.max(1, recipe.ingredients.length)) * 100
              );

              return (
                <article
                  key={recipe.id}
                  data-testid={`recipe-card-${recipe.id}`}
                  className="surface-card card-interactive group flex flex-col justify-between rounded-[24px] p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D94E1F]/10 px-2.5 py-1 text-xs font-bold tabular-nums text-[#C84316] dark:bg-[#F06533]/18 dark:text-[#FA7B4D]">
                        <Clock className="h-3.5 w-3.5" />
                        {pluralizeRu(recipe.totalTimeMinutes, RU_FORMS.minutes)}
                      </span>
                      {recipe.isDemo && (
                        <span className="rounded-full bg-[#F4F1EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#665E57] dark:bg-[#24201D] dark:text-[#A19990]">
                          Демо-пример
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-[18px] font-bold leading-snug tracking-[-0.018em] text-[#171412] transition-colors duration-150 group-hover:text-[#D94E1F] dark:text-[#F5F2EE] dark:group-hover:text-[#F06533]">
                      {recipe.title}
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[#665E57] dark:text-[#A19990]">
                      {recipe.summary}
                    </p>

                    {/* Метаданные с tabular-nums */}
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold tabular-nums text-[#4A433D] dark:text-[#C8C0B7]">
                      <span className="inline-flex items-center gap-1">
                        <Flame className="h-3.5 w-3.5 text-[#D94E1F] dark:text-[#F06533]" />
                        {recipe.caloriesPerServing} ккал
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#8A8178]" />
                        {pluralizeRu(recipe.servings, RU_FORMS.servings)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Utensils className="h-3.5 w-3.5 text-[#8A8178]" />
                        {recipe.difficulty}
                      </span>
                    </div>

                    {/* Прогресс совпадения продуктов */}
                    <div className="mt-4 rounded-xl bg-[#F4F1EC]/80 p-3 dark:bg-[#11100E]">
                      <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums">
                        <span className="text-emerald-700 dark:text-emerald-400">
                          Есть на кухне: {pantryCount} из {recipe.ingredients.length}
                        </span>
                        <span className="text-[#665E57] dark:text-[#A19990]">{pantryPercent}%</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#171412]/10 dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-[width] duration-300 [transition-timing-function:var(--ease-out)]"
                          style={{ width: `${pantryPercent}%` }}
                        />
                      </div>
                    </div>

                    {recipe.dietTags.length > 0 && (
                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {recipe.dietTags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-[#F4F1EC] px-2 py-0.5 text-[11px] font-medium text-[#4A433D] dark:bg-[#24201D] dark:text-[#C8C0B7]"
                          >
                            {DIET_TAG_LABELS[tag] ?? tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {recipe.allergensWarning.length > 0 && (
                      <div className="mt-3 flex items-start gap-1.5 text-[11px] leading-snug text-[#787068] dark:text-[#968D84]">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span className="line-clamp-2">
                          Аллергены: {recipe.allergensWarning.join(', ')}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedRecipeId(recipe.id)}
                    data-testid={`open-recipe-${recipe.id}`}
                    className="pressable surface-hairline mt-6 w-full rounded-2xl bg-[#FAF9F7] py-2.5 text-sm font-bold text-[#171412] hover:bg-[#171412] hover:text-[#FAF9F7] dark:bg-[#221F1C] dark:text-[#F5F2EE] dark:hover:bg-[#F5F2EE] dark:hover:text-[#171412]"
                  >
                    Открыть рецепт и таймеры
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
