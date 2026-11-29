'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { FAQ_ITEMS } from '@/lib/data/demoRecipes';

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq-section" className="py-14 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#D94E1F] dark:text-[#F06533]">
            <HelpCircle className="h-3.5 w-3.5" /> Частые вопросы
          </span>
          <h2 className="heading-section mt-1.5 text-2xl font-extrabold text-[#171412] sm:text-[32px] dark:text-[#F5F2EE]">
            Ответы про <code className="font-mono">AQ.</code>-ключи, модели и приватность
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className="surface-card overflow-hidden rounded-2xl"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="pressable flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[14.5px] font-bold tracking-[-0.01em] text-[#171412] hover:text-[#D94E1F] dark:text-[#F5F2EE] dark:hover:text-[#F06533]"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={clsx(
                      'h-4 w-4 shrink-0 text-[#8A8178] transition-transform duration-200 [transition-timing-function:var(--ease-out)]',
                      isOpen && 'rotate-180 text-[#D94E1F] dark:text-[#F06533]'
                    )}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-[#171412]/[0.06] px-5 py-4 text-[13.5px] leading-relaxed text-[#665E57] dark:border-white/[0.07] dark:text-[#B5AEA6]">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
