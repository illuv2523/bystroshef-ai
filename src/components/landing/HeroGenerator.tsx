'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import clsx from 'clsx';
import {
  AlertCircle,
  Camera,
  ChevronDown,
  Clock,
  Cpu,
  Flame,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import {
  DIET_TAG_LABELS,
  DietTagId,
  EQUIPMENT_LABELS,
  EquipmentId,
  QUICK_INGREDIENT_CHIPS,
} from '@/lib/data/demoRecipes';
import { compressImageForGemini } from '@/lib/imageCompressor';
import { getDisplayModelLabel } from '@/lib/gemini/router';
import { RU_FORMS, pluralizeRu } from '@/lib/formatRu';

const TIME_OPTIONS = [5, 10, 15, 25] as const;

export function HeroGenerator() {
  const filters = useAppStore((s) => s.filters);
  const heroImage = useAppStore((s) => s.heroImage);
  const isGeneratingRecipes = useAppStore((s) => s.isGeneratingRecipes);
  const recipeError = useAppStore((s) => s.recipeError);
  const modelMode = useAppStore((s) => s.modelMode);

  const addIngredient = useAppStore((s) => s.addIngredient);
  const removeIngredient = useAppStore((s) => s.removeIngredient);
  const setFilters = useAppStore((s) => s.setFilters);
  const toggleDietTag = useAppStore((s) => s.toggleDietTag);
  const toggleEquipment = useAppStore((s) => s.toggleEquipment);
  const addAllergy = useAppStore((s) => s.addAllergy);
  const removeAllergy = useAppStore((s) => s.removeAllergy);
  const setHeroImage = useAppStore((s) => s.setHeroImage);
  const generateRecipes = useAppStore((s) => s.generateRecipes);
  const setModelMode = useAppStore((s) => s.setModelMode);
  const openKeyModal = useAppStore((s) => s.openKeyModal);

  const [ingredientInput, setIngredientInput] = useState('');
  const [allergyInput, setAllergyInput] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const commitIngredientInput = () => {
    const parts = ingredientInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const part of parts) {
      addIngredient(part);
    }
    setIngredientInput('');
  };

  const handleIngredientKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commitIngredientInput();
    } else if (e.key === 'Backspace' && !ingredientInput && filters.ingredients.length > 0) {
      removeIngredient(filters.ingredients[filters.ingredients.length - 1]);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError(null);
    setIsCompressing(true);
    try {
      const compressed = await compressImageForGemini(file);
      setHeroImage({
        mimeType: compressed.mimeType,
        base64Data: compressed.base64Data,
        previewDataUrl: compressed.previewDataUrl,
      });
      const kb = Math.max(1, Math.round(compressed.compressedSizeBytes / 1024));
      toast.success('Фото подготовлено', {
        description: `Сжато до ${compressed.width}×${compressed.height} px (${kb} КБ), EXIF/GPS удалены.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось обработать фото.';
      setImageError(msg);
      toast.error(msg);
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ingredientInput.trim()) {
      commitIngredientInput();
    }
    await generateRecipes();
  };

  // Вычисляем clip-path для сегментного переключателя времени (Emil clip-path tabs recipe)
  const activeTimeIdx = Math.max(
    0,
    TIME_OPTIONS.findIndex((m) => m === filters.maxTimeMinutes)
  );
  const leftInsetPct = (activeTimeIdx / TIME_OPTIONS.length) * 100;
  const rightInsetPct = ((TIME_OPTIONS.length - 1 - activeTimeIdx) / TIME_OPTIONS.length) * 100;

  const advancedCount =
    filters.equipment.length + filters.dietTags.length + filters.allergies.length;

  return (
    <section id="top" className="hero-ambient relative overflow-x-clip pb-14 pt-12 sm:pb-20 sm:pt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="choreo-deco surface-hairline mb-5 inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#665E57] backdrop-blur-md dark:bg-[#171513]/85 dark:text-[#C8C0B7]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>BYOK Zero-Persistence · Нативный Gemini Interactions API</span>
          </div>

          <h1 className="choreo-lead heading-display text-4xl font-extrabold text-[#171412] sm:text-[54px] dark:text-[#F5F2EE]">
            Рецепты за{' '}
            <span className="text-[#D94E1F] dark:text-[#F06533]">5–25 минут</span>
            <br className="hidden sm:inline" /> из того, что есть дома
          </h1>

          <p className="choreo-support-1 body-readable mx-auto mt-5 text-[15px] text-[#665E57] sm:text-[17px] dark:text-[#A19990]">
            Укажите продукты или загрузите фото холодильника — умный роутер{' '}
            <span className="font-semibold text-[#171412] dark:text-[#F5F2EE]">
              Gemini 3.5 / 3.6 / 3.8 Flash
            </span>{' '}
            подберёт пошаговые блюда со встроенными таймерами, а AI Support Agent адаптирует
            ингредиенты на лету.
          </p>
        </div>

        {/* Интерактивная форма генератора — elevated command surface */}
        <form
          onSubmit={handleSubmit}
          className="choreo-support-2 surface-raised mx-auto mt-9 max-w-4xl rounded-[28px] p-5 sm:p-7"
        >
          {/* Поле ввода ингредиентов тегами */}
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <label
                htmlFor="hero-ingredients-input"
                className="text-[13px] font-bold tracking-[-0.01em] text-[#171412] dark:text-[#F5F2EE]"
              >
                Что есть на кухне?
              </label>
              <a
                href="#models-section"
                className="pressable inline-flex items-center gap-1.5 rounded-full bg-[#F4F1EC] px-2.5 py-1 text-[11px] font-semibold text-[#665E57] hover:text-[#171412] dark:bg-[#1F1C19] dark:text-[#A19990] dark:hover:text-[#F5F2EE]"
              >
                <Cpu className="h-3 w-3 text-[#D94E1F] dark:text-[#F06533]" />
                <span>Модель: {getDisplayModelLabel(modelMode)}</span>
              </a>
            </div>

            <div className="flex min-h-[56px] flex-wrap items-center gap-2 rounded-2xl bg-[#F4F1EC] px-3.5 py-2.5 shadow-[inset_0_0_0_1px_rgba(23,20,18,0.08)] transition-[box-shadow,background-color] duration-150 focus-within:bg-white focus-within:shadow-[inset_0_0_0_1.5px_#D94E1F,0_0_0_4px_rgba(217,78,31,0.12)] dark:bg-[#11100E] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] dark:focus-within:bg-[#171513] dark:focus-within:shadow-[inset_0_0_0_1.5px_#F06533,0_0_0_4px_rgba(240,101,51,0.16)]">
              <AnimatePresence mode="popLayout" initial={false}>
                {filters.ingredients.map((item) => (
                  <motion.span
                    key={item}
                    layout="position"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#171412] py-1 pl-3 pr-2 text-xs font-semibold text-[#FAF9F7] dark:bg-[#F5F2EE] dark:text-[#171412]"
                  >
                    {item}
                    <button
                      type="button"
                      onClick={() => removeIngredient(item)}
                      aria-label={`Удалить ${item}`}
                      className="pressable rounded-full p-0.5 text-white/70 hover:bg-white/15 hover:text-white dark:text-[#171412]/70 dark:hover:bg-black/10 dark:hover:text-[#171412]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </motion.span>
                ))}
              </AnimatePresence>

              <input
                id="hero-ingredients-input"
                data-testid="hero-ingredients-input"
                type="text"
                value={ingredientInput}
                onChange={(e) => setIngredientInput(e.target.value)}
                onKeyDown={handleIngredientKeyDown}
                onBlur={() => {
                  if (ingredientInput.trim()) commitIngredientInput();
                }}
                placeholder={
                  filters.ingredients.length === 0
                    ? 'Например: яйца, помидоры, сыр (Enter или запятая)...'
                    : 'Добавить ещё продукт...'
                }
                className="min-w-[200px] flex-1 bg-transparent py-1 text-sm text-[#171412] outline-none placeholder:text-[#8A8178] dark:text-[#F5F2EE] dark:placeholder:text-[#787068]"
              />
            </div>

            {/* 6 быстрых чипсов-подсказок */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-[#665E57] dark:text-[#A19990]">
                Быстро добавить:
              </span>
              {QUICK_INGREDIENT_CHIPS.map((chip) => {
                const selected = filters.ingredients.some(
                  (i) => i.toLowerCase() === chip.toLowerCase()
                );
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => (selected ? removeIngredient(chip) : addIngredient(chip))}
                    className={clsx(
                      'pressable inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold',
                      selected
                        ? 'bg-[#D94E1F] text-white shadow-[0_1px_3px_rgba(217,78,31,0.3)] dark:bg-[#F06533]'
                        : 'surface-hairline bg-white text-[#4A433D] hover:bg-[#F4F1EC] dark:bg-[#1F1C19] dark:text-[#D1C9C0] dark:hover:bg-[#292521]'
                    )}
                  >
                    <Plus
                      className={clsx(
                        'h-3 w-3 transition-transform duration-150',
                        selected && 'rotate-45'
                      )}
                    />
                    {chip}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Время (clip-path segmented control), порции и фото */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {/* Сегментный переключатель времени с clip-path sweep */}
            <div>
              <span className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#665E57] dark:text-[#A19990]">
                <Clock className="h-3.5 w-3.5" /> Макс. время
              </span>
              <div className="relative rounded-xl bg-[#F4F1EC] p-1 shadow-[inset_0_0_0_1px_rgba(23,20,18,0.06)] dark:bg-[#11100E] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
                {/* Базовый слой */}
                <div className="grid grid-cols-4">
                  {TIME_OPTIONS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setFilters({ maxTimeMinutes: mins })}
                      className="pressable relative z-10 rounded-[9px] py-2 text-xs font-semibold tabular-nums text-[#665E57] hover:text-[#171412] dark:text-[#A19990] dark:hover:text-[#F5F2EE]"
                    >
                      {mins} м
                    </button>
                  ))}
                </div>
                {/* Дублированный активный слой с clip-path анимацией */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1 grid grid-cols-4 rounded-[9px] bg-[#171412] text-[#FAF9F7] shadow-xs dark:bg-[#F5F2EE] dark:text-[#171412]"
                  style={{
                    clipPath: `inset(0 ${rightInsetPct}% 0 ${leftInsetPct}% round 9px)`,
                    transition: 'clip-path 240ms var(--ease-in-out)',
                  }}
                >
                  {TIME_OPTIONS.map((mins) => (
                    <span
                      key={mins}
                      className="flex items-center justify-center py-2 text-xs font-bold tabular-nums"
                    >
                      {mins} м
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Порции */}
            <div>
              <span className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#665E57] dark:text-[#A19990]">
                <Users className="h-3.5 w-3.5" /> Порций
              </span>
              <div className="flex items-center justify-between rounded-xl bg-[#F4F1EC] px-2 py-1.5 shadow-[inset_0_0_0_1px_rgba(23,20,18,0.06)] dark:bg-[#11100E] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
                <button
                  type="button"
                  onClick={() => setFilters({ servings: Math.max(1, filters.servings - 1) })}
                  aria-label="Уменьшить порции"
                  className="pressable surface-hairline flex h-8 w-8 items-center justify-center rounded-lg bg-white text-sm font-bold text-[#171412] hover:bg-[#FAF9F7] dark:bg-[#1F1C19] dark:text-[#F5F2EE]"
                >
                  −
                </button>
                <span className="text-sm font-bold tabular-nums text-[#171412] dark:text-[#F5F2EE]">
                  {pluralizeRu(filters.servings, RU_FORMS.servings)}
                </span>
                <button
                  type="button"
                  onClick={() => setFilters({ servings: Math.min(12, filters.servings + 1) })}
                  aria-label="Увеличить порции"
                  className="pressable surface-hairline flex h-8 w-8 items-center justify-center rounded-lg bg-white text-sm font-bold text-[#171412] hover:bg-[#FAF9F7] dark:bg-[#1F1C19] dark:text-[#F5F2EE]"
                >
                  +
                </button>
              </div>
            </div>

            {/* Загрузка фото продуктов */}
            <div>
              <span className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#665E57] dark:text-[#A19990]">
                <Camera className="h-3.5 w-3.5" /> Фото холодильника
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              {heroImage ? (
                <div className="flex h-[44px] items-center justify-between gap-2 rounded-xl bg-emerald-500/10 px-2.5 shadow-[inset_0_0_0_1px_rgba(16,185,129,0.3)] dark:bg-emerald-500/15">
                  <div className="flex items-center gap-2 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={heroImage.previewDataUrl}
                      alt="Загруженное фото продуктов"
                      className="h-7 w-7 shrink-0 rounded-md object-cover"
                    />
                    <span className="truncate text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      Фото готово (без EXIF)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHeroImage(null)}
                    aria-label="Удалить фото"
                    className="pressable rounded-md p-1 text-[#665E57] hover:bg-red-500/15 hover:text-red-600 dark:text-[#A19990]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isCompressing}
                  className="pressable flex h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#171412]/20 bg-[#F4F1EC]/70 px-3 text-xs font-semibold text-[#4A433D] hover:border-[#D94E1F]/60 hover:bg-[#D94E1F]/[0.05] hover:text-[#171412] dark:border-white/15 dark:bg-[#11100E] dark:text-[#C8C0B7] dark:hover:border-[#F06533]/60 dark:hover:text-[#F5F2EE]"
                >
                  {isCompressing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D94E1F]" /> Сжимаем фото...
                    </>
                  ) : (
                    <>
                      <Camera className="h-3.5 w-3.5 text-[#D94E1F] dark:text-[#F06533]" /> Загрузить фото (≤ 5 МБ)
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {imageError && (
            <p className="mt-2.5 text-xs font-medium text-red-600 dark:text-red-400">
              {imageError}
            </p>
          )}

          {/* Расширенные фильтры с плавным раскрытием */}
          <div className="mt-5 border-t border-[#171412]/[0.06] pt-3.5 dark:border-white/[0.07]">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              aria-expanded={showAdvanced}
              className="pressable inline-flex items-center gap-1.5 text-xs font-semibold text-[#665E57] hover:text-[#171412] dark:text-[#A19990] dark:hover:text-[#F5F2EE]"
            >
              <ChevronDown
                className={clsx(
                  'h-4 w-4 transition-transform duration-200 [transition-timing-function:var(--ease-out)]',
                  showAdvanced && 'rotate-180 text-[#D94E1F]'
                )}
              />
              <span>Техника, диеты и аллергии</span>
              {advancedCount > 0 && (
                <span className="rounded-full bg-[#D94E1F]/12 px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#D94E1F] dark:bg-[#F06533]/20 dark:text-[#F06533]">
                  {advancedCount}
                </span>
              )}
            </button>

            <AnimatePresence initial={false}>
              {showAdvanced && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                  className="overflow-hidden"
                >
                  <div className="mt-3.5 space-y-4 rounded-2xl bg-[#F4F1EC]/85 p-4 dark:bg-[#11100E]">
                    <div>
                      <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.05em] text-[#665E57] dark:text-[#A19990]">
                        Кухонная техника
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(Object.keys(EQUIPMENT_LABELS) as EquipmentId[]).map((eq) => {
                          const active = filters.equipment.includes(eq);
                          return (
                            <button
                              key={eq}
                              type="button"
                              onClick={() => toggleEquipment(eq)}
                              className={clsx(
                                'pressable rounded-full px-3 py-1 text-xs font-semibold',
                                active
                                  ? 'bg-[#171412] text-white dark:bg-[#F5F2EE] dark:text-[#171412]'
                                  : 'surface-hairline bg-white text-[#4A433D] hover:bg-[#FAF9F7] dark:bg-[#1F1C19] dark:text-[#C8C0B7]'
                              )}
                            >
                              {EQUIPMENT_LABELS[eq]}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.05em] text-[#665E57] dark:text-[#A19990]">
                        Диетические предпочтения
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(Object.keys(DIET_TAG_LABELS) as DietTagId[]).map((tag) => {
                          const active = filters.dietTags.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleDietTag(tag)}
                              className={clsx(
                                'pressable rounded-full px-3 py-1 text-xs font-semibold',
                                active
                                  ? 'bg-emerald-600 text-white'
                                  : 'surface-hairline bg-white text-[#4A433D] hover:bg-[#FAF9F7] dark:bg-[#1F1C19] dark:text-[#C8C0B7]'
                              )}
                            >
                              {DIET_TAG_LABELS[tag]}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.05em] text-[#665E57] dark:text-[#A19990]">
                        Аллергии (в Авто-режиме активирует Gemini 3.8 Flash)
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {filters.allergies.map((item) => (
                          <span
                            key={item}
                            className="inline-flex items-center gap-1 rounded-full bg-red-500/12 px-2.5 py-1 text-xs font-semibold text-red-700 dark:bg-red-500/20 dark:text-red-300"
                          >
                            Без: {item}
                            <button
                              type="button"
                              onClick={() => removeAllergy(item)}
                              aria-label={`Удалить аллерген ${item}`}
                              className="pressable rounded-full p-0.5 hover:bg-red-500/20"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                        <input
                          type="text"
                          value={allergyInput}
                          onChange={(e) => setAllergyInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (allergyInput.trim()) {
                                addAllergy(allergyInput);
                                setAllergyInput('');
                              }
                            }
                          }}
                          placeholder="Например: орехи, лактоза (Enter)"
                          className="surface-hairline rounded-xl bg-white px-3 py-1.5 text-xs text-[#171412] outline-none focus:shadow-[0_0_0_1.5px_#D94E1F] dark:bg-[#171513] dark:text-[#F5F2EE]"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Ошибки генерации с action-кнопками */}
          {recipeError && (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-800 shadow-[inset_0_0_0_1px_rgba(239,68,68,0.24)] dark:bg-red-500/15 dark:text-red-200"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                <span>{recipeError.message}</span>
              </div>
              <div className="flex items-center gap-2">
                {recipeError.code === 'GEMINI_QUOTA_EXCEEDED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setModelMode('gemini-3.5-flash-lite');
                      toast.info('Переключено на Gemini 3.5 Flash-Lite');
                      void generateRecipes();
                    }}
                    className="pressable rounded-lg bg-[#D94E1F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#BF4116]"
                  >
                    Переключиться на Gemini 3.5 Flash-Lite
                  </button>
                )}
                {recipeError.code === 'GEMINI_KEY_INVALID_OR_REVOKED' && (
                  <button
                    type="button"
                    onClick={openKeyModal}
                    className="pressable rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Обновить ключ
                  </button>
                )}
                {recipeError.code === 'MODEL_OVERLOADED' && (
                  <button
                    type="button"
                    onClick={() => void generateRecipes()}
                    className="pressable inline-flex items-center gap-1 rounded-lg bg-[#171412] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2B2623]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Повторить запрос
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Нижняя панель CTA */}
          <div className="mt-5 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
            <p className="text-xs text-[#665E57] dark:text-[#A19990]">
              3 интерактивных демо-рецепта доступны сразу. Для ИИ-подбора подключите{' '}
              <code className="rounded bg-[#F4F1EC] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#171412] dark:bg-[#1F1C19] dark:text-[#F5F2EE]">
                AQ.
              </code>
              -ключ.
            </p>
            <button
              type="submit"
              disabled={isGeneratingRecipes}
              data-testid="generate-recipes-button"
              className="pressable inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#E55825] to-[#C94417] px-6 py-3 text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_14px_-2px_rgba(217,78,31,0.42)] hover:from-[#EB612E] hover:to-[#D4491A] disabled:opacity-70"
            >
              <span
                className={clsx(
                  'blur-swap inline-flex items-center gap-2',
                  isGeneratingRecipes && 'opacity-90'
                )}
              >
                {isGeneratingRecipes ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Подбираем рецепты...
                  </>
                ) : (
                  <>
                    <Flame className="h-4 w-4" />
                    Подобрать быстрые рецепты
                    <Sparkles className="h-3.5 w-3.5 opacity-85" />
                  </>
                )}
              </span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
