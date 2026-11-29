'use client';

import { ArrowUpRight, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { QUICK_CATEGORY_PRESETS, QuickCategoryPreset } from '@/lib/data/demoRecipes';
import { useAppStore } from '@/store/appStore';

export function Categories() {
  const setFilters = useAppStore((s) => s.setFilters);

  const applyPreset = (preset: QuickCategoryPreset) => {
    setFilters({
      ingredients: [...preset.filters.ingredients],
      maxTimeMinutes: preset.filters.maxTimeMinutes,
      dietTags: [...preset.filters.dietTags],
      equipment: [...preset.filters.equipment],
    });
    toast.success(`Сценарий «${preset.title}» применён`, {
      description: `Продукты: ${preset.filters.ingredients.join(', ')} · до ${preset.filters.maxTimeMinutes} мин`,
    });
    document.getElementById('top')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="categories-section" className="py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#D94E1F] dark:text-[#F06533]">
            <Zap className="h-3.5 w-3.5" /> Быстрые пресеты
          </span>
          <h2 className="heading-section mt-1.5 text-2xl font-extrabold text-[#171412] sm:text-[32px] dark:text-[#F5F2EE]">
            Сценарии на каждый день
          </h2>
          <p className="body-readable mt-2 text-sm text-[#665E57] dark:text-[#A19990]">
            Один клик — и нужные продукты, техника и лимит времени автоматически подставляются в
            генератор.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_CATEGORY_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className="surface-card card-interactive pressable group flex flex-col justify-between rounded-[22px] p-5 text-left"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#D94E1F]/10 px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#C84316] dark:bg-[#F06533]/18 dark:text-[#FA7B4D]">
                    {preset.badge}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#8A8178] transition-transform duration-200 [transition-timing-function:var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#D94E1F] dark:group-hover:text-[#F06533]" />
                </div>
                <h3 className="mt-3.5 text-[16px] font-bold tracking-[-0.015em] text-[#171412] dark:text-[#F5F2EE]">
                  {preset.title}
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[#665E57] dark:text-[#A19990]">
                  {preset.subtitle}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {preset.filters.ingredients.map((ing) => (
                  <span
                    key={ing}
                    className="rounded-md bg-[#F4F1EC] px-2 py-0.5 text-[11px] font-medium text-[#4A433D] dark:bg-[#24201D] dark:text-[#C8C0B7]"
                  >
                    {ing}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
