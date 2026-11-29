'use client';

import { useTheme } from 'next-themes';
import { ChefHat, Moon, Sparkles, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { KeyStatusBadge } from '@/components/auth/KeyStatusBadge';
import { useAppStore } from '@/store/appStore';

const emptySubscribe = () => () => {};

const NAV_ITEMS = [
  { href: '#recipes-section', label: 'Рецепты' },
  { href: '#categories-section', label: 'Сценарии' },
  { href: '#models-section', label: 'Модели Gemini' },
  { href: '#key-guide-section', label: 'Ключ AQ.' },
  { href: '#faq-section', label: 'Вопросы' },
] as const;

export function Header() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const openAgent = useAppStore((s) => s.openAgent);

  return (
    <header className="surface-chrome sticky top-0 z-40 h-16">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="pressable flex items-center gap-2.5 text-[#171412] dark:text-[#F5F2EE]"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-gradient-to-b from-[#E85D2A] to-[#C84316] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_6px_rgba(217,78,31,0.32)]">
            <ChefHat className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
          <div className="leading-none">
            <span className="block text-[15px] font-extrabold tracking-[-0.02em]">
              БыстроШеф AI
            </span>
            <span className="mt-0.5 hidden font-mono text-[10px] font-medium text-[#665E57] sm:block dark:text-[#A19990]">
              Gemini 3.5 · 3.6 · 3.8
            </span>
          </div>
        </a>

        <nav
          aria-label="Основная навигация"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="pressable rounded-lg px-3 py-1.5 text-[13px] font-medium text-[#665E57] hover:bg-[#171412]/[0.04] hover:text-[#171412] dark:text-[#A19990] dark:hover:bg-white/[0.06] dark:hover:text-[#F5F2EE]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <KeyStatusBadge />

          <button
            type="button"
            onClick={() => openAgent()}
            className="pressable hidden items-center gap-1.5 rounded-full bg-[#171412] px-3.5 py-1.5 text-xs font-semibold text-[#FAF9F7] shadow-[0_1px_2px_rgba(0,0,0,0.18)] hover:bg-[#2B2623] md:inline-flex dark:bg-[#F5F2EE] dark:text-[#171412] dark:hover:bg-white"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#F06533] dark:text-[#D94E1F]" />
            <span>AI Агент</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            aria-label="Переключить тему оформления"
            className="pressable surface-hairline flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#171412] hover:bg-[#F4F1EC] dark:bg-[#1C1917] dark:text-[#F5F2EE] dark:hover:bg-[#26221F]"
          >
            {mounted ? (
              resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-[#665E57]" />
              )
            ) : (
              <Sun className="h-4 w-4 opacity-0" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
