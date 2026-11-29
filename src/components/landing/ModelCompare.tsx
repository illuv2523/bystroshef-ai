'use client';

import clsx from 'clsx';
import { toast } from 'sonner';
import { Brain, Check, Cpu, Gauge, Sparkles } from 'lucide-react';
import { AVAILABLE_MODELS, MODEL_REGISTRY } from '@/lib/gemini/models';
import { useAppStore } from '@/store/appStore';

export function ModelCompare() {
  const modelMode = useAppStore((s) => s.modelMode);
  const setModelMode = useAppStore((s) => s.setModelMode);

  const handleSelectModel = (mode: typeof modelMode, label: string) => {
    setModelMode(mode);
    toast.success(`Активный режим: ${label}`);
  };

  return (
    <section id="models-section" className="py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#D94E1F] dark:text-[#F06533]">
              <Cpu className="h-3.5 w-3.5" /> Нативный Interactions API
            </span>
            <h2 className="heading-section mt-1.5 text-2xl font-extrabold text-[#171412] sm:text-[32px] dark:text-[#F5F2EE]">
              Линейка Gemini 3.5 / 3.6 / 3.8
            </h2>
            <p className="body-readable mt-2 text-sm text-[#665E57] dark:text-[#A19990]">
              Авто-роутер сам подбирает оптимальную модель под сложность запроса, либо вы можете
              зафиксировать нужную модель вручную.
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleSelectModel('auto', 'Авто-роутер (3.5 / 3.6 / 3.8)')}
            className={clsx(
              'pressable inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold',
              modelMode === 'auto'
                ? 'bg-[#171412] text-[#FAF9F7] shadow-[0_2px_8px_rgba(23,20,18,0.18)] dark:bg-[#F5F2EE] dark:text-[#171412]'
                : 'surface-hairline bg-white text-[#4A433D] hover:bg-[#F4F1EC] dark:bg-[#171513] dark:text-[#C8C0B7]'
            )}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#F06533] dark:text-[#D94E1F]" />
            {modelMode === 'auto' ? 'Активен: Авто-роутер' : 'Включить Авто-роутер'}
          </button>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {AVAILABLE_MODELS.map((id) => {
            const spec = MODEL_REGISTRY[id];
            const isSelected = modelMode === id;
            const isBalanced = id === 'gemini-3.6-flash';

            return (
              <div
                key={id}
                className={clsx(
                  'surface-card card-interactive relative flex flex-col justify-between rounded-[24px] p-6',
                  isSelected &&
                    'ring-2 ring-[#D94E1F] ring-offset-2 ring-offset-[#FAF9F7] dark:ring-[#F06533] dark:ring-offset-[#0E0D0C]'
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <code className="rounded-lg bg-[#F4F1EC] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#171412] dark:bg-[#24201D] dark:text-[#E5DFD8]">
                      {spec.id}
                    </code>
                    {isBalanced && (
                      <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                        Оптимум
                      </span>
                    )}
                    {id === 'gemini-3.8-flash' && (
                      <span className="rounded-full bg-violet-500/12 px-2.5 py-0.5 text-[11px] font-bold text-violet-800 dark:bg-violet-500/20 dark:text-violet-300">
                        Max Reasoning
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 text-xl font-extrabold tracking-[-0.02em] text-[#171412] dark:text-[#F5F2EE]">
                    {spec.label}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-[#D94E1F] dark:text-[#F06533]">
                    {spec.tagline}
                  </p>
                  <p className="mt-3 text-[13px] leading-relaxed text-[#665E57] dark:text-[#A19990]">
                    {spec.bestFor}
                  </p>

                  <dl className="mt-5 space-y-2.5 border-t border-[#171412]/[0.07] pt-4 text-xs dark:border-white/[0.08]">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="flex items-center gap-1.5 text-[#665E57] dark:text-[#A19990]">
                        <Gauge className="h-3.5 w-3.5" /> Скорость
                      </dt>
                      <dd className="font-semibold tabular-nums text-[#171412] dark:text-[#F5F2EE]">
                        {spec.speedRating}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="flex items-center gap-1.5 text-[#665E57] dark:text-[#A19990]">
                        <Brain className="h-3.5 w-3.5" /> Мышление
                      </dt>
                      <dd className="font-semibold text-[#171412] dark:text-[#F5F2EE]">
                        {spec.reasoningRating}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#665E57] dark:text-[#A19990]">thinking_level</dt>
                      <dd className="flex flex-wrap justify-end gap-1">
                        {spec.supportedThinkingLevels.map((lvl) => (
                          <span
                            key={lvl}
                            className="rounded bg-[#F4F1EC] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#171412] dark:bg-[#24201D] dark:text-[#E5DFD8]"
                          >
                            {lvl}
                          </span>
                        ))}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#665E57] dark:text-[#A19990]">Контекст и фото</dt>
                      <dd className="font-mono text-[11px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        1M ctx · Vision
                      </dd>
                    </div>
                  </dl>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectModel(id, spec.label)}
                  data-testid={`select-model-${id}`}
                  className={clsx(
                    'pressable mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-2xl py-2.5 text-sm font-bold',
                    isSelected
                      ? 'bg-[#D94E1F] text-white shadow-[0_2px_8px_rgba(217,78,31,0.3)] dark:bg-[#F06533]'
                      : 'surface-hairline bg-[#FAF9F7] text-[#171412] hover:bg-[#171412] hover:text-[#FAF9F7] dark:bg-[#221F1C] dark:text-[#F5F2EE] dark:hover:bg-[#F5F2EE] dark:hover:text-[#171412]'
                  )}
                >
                  {isSelected ? (
                    <>
                      <Check className="h-4 w-4" /> Выбрана эта модель
                    </>
                  ) : (
                    'Выбрать эту модель'
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
