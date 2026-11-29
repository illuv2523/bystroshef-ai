'use client';

import {
  AlertOctagon,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { useAppStore } from '@/store/appStore';

const STEPS = [
  {
    num: '01',
    title: 'Откройте Google AI Studio',
    desc: 'Войдите в свой Google-аккаунт на aistudio.google.com/apikey — создание ключа бесплатно в рамках квот AI Studio.',
  },
  {
    num: '02',
    title: 'Создайте новый Auth-ключ (AQ.)',
    desc: 'Нажмите «Create API key» и выберите новый формат Authorization API Key, начинающийся с префикса AQ.',
  },
  {
    num: '03',
    title: 'Подключите ключ в «БыстроШеф AI»',
    desc: 'Нажмите кнопку ниже и вставьте ключ в защищённое окно (никогда не вводите ключ в текст чата).',
  },
  {
    num: '04',
    title: 'Готовьте за минуты с Zero-Persistence',
    desc: 'Ключ пройдёт мгновенную live-проверку через Gemini 3.5 Flash-Lite и останется только в вашем браузере.',
  },
];

export function KeyGuide() {
  const openKeyModal = useAppStore((s) => s.openKeyModal);

  return (
    <section id="key-guide-section" className="py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="surface-card rounded-[30px] p-6 sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-emerald-700 dark:text-emerald-400">
                <KeyRound className="h-3.5 w-3.5" /> BYOK за 60 секунд
              </span>
              <h2 className="heading-section mt-1.5 text-2xl font-extrabold text-[#171412] sm:text-[32px] dark:text-[#F5F2EE]">
                Как получить новый{' '}
                <code className="rounded-lg bg-[#F4F1EC] px-2 py-0.5 font-mono text-[0.88em] text-[#D94E1F] dark:bg-[#24201D] dark:text-[#F06533]">
                  AQ.
                </code>
                -ключ
              </h2>
              <p className="body-readable mt-2 text-sm text-[#665E57] dark:text-[#A19990]">
                Вы используете собственный лимит Google AI Studio напрямую — без подписок,
                посредников и хранения ключа на сервере.
              </p>
            </div>

            {/* Визуальный бейдж AIza vs AQ. */}
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#F4F1EC] p-2.5 text-xs shadow-[inset_0_0_0_1px_rgba(23,20,18,0.06)] dark:bg-[#11100E] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/12 px-3 py-1.5 font-mono font-bold text-red-700 dark:bg-red-500/20 dark:text-red-300">
                <AlertOctagon className="h-3.5 w-3.5" /> AIza... (устарел)
              </span>
              <span className="font-bold text-[#8A8178]">→</span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/12 px-3 py-1.5 font-mono font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" /> AQ.... (поддерживается)
              </span>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-2xl bg-[#FAF9F7] p-5 shadow-[inset_0_0_0_1px_rgba(23,20,18,0.06)] dark:bg-[#11100E] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
              >
                <span className="inline-flex h-7 items-center rounded-lg bg-[#D94E1F]/10 px-2 font-mono text-xs font-bold tabular-nums text-[#D94E1F] dark:bg-[#F06533]/18 dark:text-[#F06533]">
                  {step.num}
                </span>
                <h3 className="mt-3 text-[15px] font-bold tracking-[-0.015em] text-[#171412] dark:text-[#F5F2EE]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#665E57] dark:text-[#A19990]">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={openKeyModal}
              className="pressable inline-flex items-center gap-2 rounded-2xl bg-[#171412] px-5 py-3 text-sm font-bold text-[#FAF9F7] shadow-[0_2px_10px_rgba(23,20,18,0.2)] hover:bg-[#2B2623] dark:bg-[#F5F2EE] dark:text-[#171412] dark:hover:bg-white"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-400 dark:text-emerald-600" />
              Проверить мой ключ
            </button>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="pressable surface-hairline inline-flex items-center gap-1.5 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-[#171412] hover:bg-[#F4F1EC] dark:bg-[#1F1C19] dark:text-[#F5F2EE] dark:hover:bg-[#2A2622]"
            >
              Открыть Google AI Studio
              <ExternalLink className="h-4 w-4 text-[#665E57] dark:text-[#A19990]" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
