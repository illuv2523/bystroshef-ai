# БыстроШеф AI — AI Support Agent и Лендинг подбора быстрых рецептов

Веб-приложение для подбора быстрых рецептов (5–25 минут) и потоковый **AI Support Agent** на базе **Next.js (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, **Zod** и официального SDK **`@google/genai` (нативный Interactions API)**.

## Ключевые архитектурные инварианты

1. **BYOK Zero-Persistence (`AQ.`):**
   - Поддерживаются только новые Google AI Studio Authorization API Keys с префиксом `AQ.`.
   - Устаревшие ключи `AIza...` жёстко блокируются на клиенте (без сетевого запроса) и на сервере (`400 LEGACY_AIZA_KEY_UNSUPPORTED`).
   - На сервере ключ существует только в RAM на время обработки одного HTTP-запроса, исключён из логов и нигде не сохраняется.
   - В браузере по умолчанию используется `sessionStorage`; опциональный режим «Запомнить на устройстве» шифрует ключ через **Web Crypto AES-GCM 256-bit** с неэкспортируемым `CryptoKey` в IndexedDB.
2. **Модельный стек (Interactions API):**
   - `gemini-3.5-flash-lite` (вместо `gemini-3.5-flash`), `gemini-3.6-flash`, `gemini-3.8-flash`.
   - Автоматическая нормализация `thinking_level`: для `gemini-3.8-flash` значение `minimal` повышается до `low`.
   - Детерминированный авто-роутер + однократный fallback `3.8 → 3.6` при `503` / таймауте (`> 15 с`), без автоповтора при `429`.
3. **Строгая санитизация запросов:**
   - Устаревшие параметры `temperature`, `top_p`, `top_k` никогда не передаются в Gemini API.
   - Prefilled model turns запрещены: история сообщений всегда завершается `user_input` или `function_result`.

## Запуск проекта

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Тестирование и проверки

```bash
npm run typecheck   # Проверка типов TypeScript
npm run test        # Модульные и интеграционные тесты (Vitest)
npm run build       # Production-сборка Next.js
npm run test:e2e    # E2E-тесты Playwright
```
