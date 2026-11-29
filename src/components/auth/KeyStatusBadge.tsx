'use client';

import { KeyRound, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/appStore';
import { getDisplayModelLabel } from '@/lib/gemini/router';

export function KeyStatusBadge() {
  const keyStatus = useAppStore((s) => s.keyStatus);
  const modelMode = useAppStore((s) => s.modelMode);
  const lastResolvedModel = useAppStore((s) => s.lastResolvedModel);
  const openKeyModal = useAppStore((s) => s.openKeyModal);
  const forgetKey = useAppStore((s) => s.forgetKey);

  const modelLabel =
    modelMode === 'auto' && lastResolvedModel
      ? getDisplayModelLabel(lastResolvedModel)
      : getDisplayModelLabel(modelMode);

  const handleForget = async () => {
    await forgetKey();
    toast.info('Ключ удалён с устройства', {
      description: 'sessionStorage, localStorage и IndexedDB полностью очищены.',
    });
  };

  if (keyStatus === 'connected') {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={openKeyModal}
          data-testid="key-status-connected"
          className="pressable inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-800 shadow-[inset_0_0_0_1px_rgba(16,185,129,0.28)] hover:bg-emerald-500/18 dark:bg-emerald-500/18 dark:text-emerald-300"
          title="Управление AQ.-ключом"
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="max-w-[180px] truncate sm:max-w-none">
            AQ. активен · {modelLabel}
          </span>
        </button>
        <button
          type="button"
          onClick={() => void handleForget()}
          data-testid="forget-key-button"
          className="pressable surface-hairline inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 text-xs font-semibold text-[#665E57] hover:bg-red-500/10 hover:text-red-700 dark:bg-[#1C1917] dark:text-[#A19990] dark:hover:bg-red-500/15 dark:hover:text-red-300"
          title="Удалить ключ из sessionStorage, localStorage и IndexedDB"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Забыть ключ</span>
        </button>
      </div>
    );
  }

  if (keyStatus === 'error') {
    return (
      <button
        type="button"
        onClick={openKeyModal}
        data-testid="key-status-error"
        className="pressable inline-flex items-center gap-1.5 rounded-full bg-red-500/12 px-3 py-1.5 text-xs font-semibold text-red-700 shadow-[inset_0_0_0_1px_rgba(239,68,68,0.28)] hover:bg-red-500/18 dark:bg-red-500/20 dark:text-red-300"
      >
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
        <span>Обновить AQ.-ключ</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={openKeyModal}
      data-testid="connect-key-button"
      className="pressable surface-hairline inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#171412] hover:bg-[#F4F1EC] dark:bg-[#1C1917] dark:text-[#F5F2EE] dark:hover:bg-[#26221F]"
    >
      <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#D94E1F] dark:text-[#F06533]" />
      <span>Подключить AQ.-ключ</span>
    </button>
  );
}
