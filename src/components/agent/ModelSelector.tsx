'use client';

import { AVAILABLE_MODELS, MODEL_REGISTRY, ModelSelectionMode } from '@/lib/gemini/models';
import { useAppStore } from '@/store/appStore';

export function ModelSelector() {
  const modelMode = useAppStore((s) => s.modelMode);
  const setModelMode = useAppStore((s) => s.setModelMode);

  return (
    <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#665E57] dark:text-[#A19990]">
      <span className="sr-only">Выбор модели Gemini</span>
      <select
        aria-label="Модель Gemini"
        data-testid="agent-model-selector"
        value={modelMode}
        onChange={(e) => setModelMode(e.target.value as ModelSelectionMode)}
        className="surface-hairline rounded-lg bg-white px-2 py-1 text-xs font-semibold text-[#171412] outline-none transition-shadow duration-150 focus:shadow-[0_0_0_1.5px_#D94E1F] dark:bg-[#1F1C19] dark:text-[#F5F2EE] dark:focus:shadow-[0_0_0_1.5px_#F06533]"
      >
        <option value="auto">Авто (3.5 / 3.6 / 3.8)</option>
        {AVAILABLE_MODELS.map((id) => (
          <option key={id} value={id}>
            {MODEL_REGISTRY[id].shortLabel}
          </option>
        ))}
      </select>
    </label>
  );
}
