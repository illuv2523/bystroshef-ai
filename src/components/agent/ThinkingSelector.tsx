'use client';

import { MODEL_REGISTRY, ThinkingLevel } from '@/lib/gemini/models';
import { useAppStore } from '@/store/appStore';

const ALL_LEVELS: readonly { id: ThinkingLevel; label: string }[] = [
  { id: 'minimal', label: 'minimal' },
  { id: 'low', label: 'low' },
  { id: 'medium', label: 'medium' },
  { id: 'high', label: 'high' },
];

export function ThinkingSelector() {
  const modelMode = useAppStore((s) => s.modelMode);
  const thinkingLevel = useAppStore((s) => s.thinkingLevel);
  const setThinkingLevel = useAppStore((s) => s.setThinkingLevel);

  const allowedLevels =
    modelMode === 'auto'
      ? (['minimal', 'low', 'medium', 'high'] as const)
      : MODEL_REGISTRY[modelMode].supportedThinkingLevels;

  return (
    <label className="flex items-center gap-1 text-[11px] font-medium text-[#665E57] dark:text-[#A19990]">
      <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#8A8178]">
        Think:
      </span>
      <select
        aria-label="Уровень мышления thinking_level"
        data-testid="agent-thinking-selector"
        value={thinkingLevel}
        onChange={(e) => setThinkingLevel(e.target.value as ThinkingLevel)}
        className="surface-hairline rounded-lg bg-white px-2 py-1 font-mono text-xs font-semibold text-[#171412] outline-none transition-shadow duration-150 focus:shadow-[0_0_0_1.5px_#D94E1F] dark:bg-[#1F1C19] dark:text-[#F5F2EE] dark:focus:shadow-[0_0_0_1.5px_#F06533]"
      >
        {ALL_LEVELS.map((lvl) => {
          const disabled = !allowedLevels.includes(lvl.id);
          return (
            <option key={lvl.id} value={lvl.id} disabled={disabled}>
              {lvl.label}
              {disabled ? ' (н/д для 3.8)' : ''}
            </option>
          );
        })}
      </select>
    </label>
  );
}
