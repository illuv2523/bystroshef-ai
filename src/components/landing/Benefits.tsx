import { Bot, Clock3, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';

const DIALOGUE_CASES = [
  {
    tag: 'Кулинарный су-шеф · Tool Calling',
    user: 'В шакшуке закончился твёрдый сыр, а готовить надо на 4 порции. Поможешь?',
    agent:
      'Пересчитал шакшуку на 4 порции (8 яиц, 4 помидора) и добавил замену прямо в чек-лист: вместо твёрдого сыра отлично подойдёт 100 г брынзы или мягкого творожного сыра за 2 минуты до готовности.',
    toolBadge: 'scale_recipe_servings + substitute_ingredient',
  },
  {
    tag: 'Техподдержка BYOK · База знаний',
    user: 'Вставил ключ AIzaSy..., а сайт его не пропускает. Что делать?',
    agent:
      'Старые ключи формата AIza... заблокированы для безопасности — платформа работает на нативном Interactions API. Создайте новый Authorization API Key с префиксом AQ. в Google AI Studio (меньше минуты) и введите его в окно «Подключить AQ.-ключ».',
    toolBadge: 'search_knowledge_base',
  },
  {
    tag: 'Аллергии и КБЖУ · Gemini 3.8 Flash',
    user: 'Нужен ужин без глютена и лактозы до 400 ккал за 15 минут из тунца и авокадо.',
    agent:
      'Переключил фильтры лендинга и исключил глютен с лактозой. Внимание: при непереносимости глютена используйте безглютеновые рисовые хлебцы и проверьте состав соусов на скрытую пшеницу.',
    toolBadge: 'filter_quick_recipes · gemini-3.8-flash',
  },
];

const METRICS = [
  { value: '< 0.8 с', label: 'TTFT простых ответов на 3.5 Flash-Lite' },
  { value: '5–25 мин', label: 'среднее время готовки всех рецептов' },
  { value: '0 байт', label: 'ключей AQ. и фото сохраняется на сервере' },
];

export function Benefits() {
  return (
    <section className="py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#D94E1F] dark:text-[#F06533]">
            <Bot className="h-3.5 w-3.5" /> AI Support Agent 2-в-1
          </span>
          <h2 className="heading-section mt-1.5 text-2xl font-extrabold text-[#171412] sm:text-[32px] dark:text-[#F5F2EE]">
            Не просто чат, а активный помощник на кухне
          </h2>
          <p className="body-readable mt-2 text-sm text-[#665E57] dark:text-[#A19990]">
            Агент управляет фильтрами лендинга, пересчитывает порции, подсвечивает замены продуктов
            в чек-листе и консультирует по встроенной базе знаний.
          </p>
        </div>

        {/* Метрики с tabular-nums */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {METRICS.map((m, i) => (
            <div
              key={m.label}
              className="surface-card flex items-center gap-4 rounded-[22px] p-5"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#D94E1F]/10 text-[#D94E1F] dark:bg-[#F06533]/18 dark:text-[#F06533]">
                {i === 0 ? (
                  <Clock3 className="h-5 w-5" />
                ) : i === 1 ? (
                  <SlidersHorizontal className="h-5 w-5" />
                ) : (
                  <ShieldCheck className="h-5 w-5" />
                )}
              </div>
              <div>
                <div className="text-2xl font-extrabold tracking-[-0.025em] tabular-nums text-[#171412] dark:text-[#F5F2EE]">
                  {m.value}
                </div>
                <div className="mt-0.5 text-xs text-[#665E57] dark:text-[#A19990]">{m.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Примеры диалогов */}
        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {DIALOGUE_CASES.map((item) => (
            <div
              key={item.tag}
              className="surface-card flex flex-col justify-between rounded-[24px] p-5"
            >
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F1EC] px-2.5 py-1 text-[11px] font-bold text-[#4A433D] dark:bg-[#24201D] dark:text-[#D1C9C0]">
                  <Sparkles className="h-3 w-3 text-[#D94E1F] dark:text-[#F06533]" />
                  {item.tag}
                </span>

                <div className="rounded-2xl rounded-tr-sm bg-[#171412] px-3.5 py-2.5 text-xs leading-relaxed text-[#FAF9F7] dark:bg-[#F06533] dark:text-white">
                  {item.user}
                </div>

                <div className="rounded-2xl rounded-tl-sm bg-[#F4F1EC] px-3.5 py-2.5 text-xs leading-relaxed text-[#171412] dark:bg-[#24201D] dark:text-[#E5DFD8]">
                  {item.agent}
                </div>
              </div>

              <div className="mt-4 border-t border-[#171412]/[0.07] pt-3 font-mono text-[11px] text-emerald-700 dark:border-white/[0.08] dark:text-emerald-400">
                tool → {item.toolBadge}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
