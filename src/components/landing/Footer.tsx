import { ChefHat, Lock } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[#171412]/[0.07] bg-[#F4F1EC]/70 py-10 dark:border-white/[0.07] dark:bg-[#11100E]">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <div className="flex items-center gap-2 font-extrabold tracking-[-0.02em] text-[#171412] dark:text-[#F5F2EE]">
            <ChefHat className="h-5 w-5 text-[#D94E1F] dark:text-[#F06533]" />
            <span>БыстроШеф AI</span>
          </div>
          <p className="body-readable mt-2 text-xs text-[#665E57] dark:text-[#A19990]">
            Интерактивный подбор быстрых рецептов и AI Support Agent на базе нативного{' '}
            <code className="font-mono">@google/genai</code> Interactions API (Gemini 3.5 Flash-Lite,
            3.6 Flash, 3.8 Flash).
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 text-xs text-[#665E57] sm:items-end dark:text-[#A19990]">
          <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
            <Lock className="h-3.5 w-3.5" />
            <span>BYOK Zero-Persistence · Без хранения AQ.-ключей и фото</span>
          </div>
          <div className="flex flex-wrap gap-4">
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors duration-150 hover:text-[#171412] dark:hover:text-[#F5F2EE]"
            >
              Google AI Studio
            </a>
            <a
              href="#key-guide-section"
              className="transition-colors duration-150 hover:text-[#171412] dark:hover:text-[#F5F2EE]"
            >
              Гайд по AQ.
            </a>
            <a
              href="#faq-section"
              className="transition-colors duration-150 hover:text-[#171412] dark:hover:text-[#F5F2EE]"
            >
              Вопросы
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
