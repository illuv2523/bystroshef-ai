export interface KnowledgeChunk {
  id: string;
  title: string;
  category: 'auth_key' | 'models' | 'privacy' | 'errors' | 'cooking' | 'features';
  keywords: string[];
  content: string;
}

export const KNOWLEDGE_BASE: KnowledgeChunk[] = [
  {
    id: 'kb_aq_key_setup',
    title: 'Как получить и подключить Authorization API Key (AQ.) в Google AI Studio',
    category: 'auth_key',
    keywords: [
      'aq',
      'ключ',
      'key',
      'aistudio',
      'google ai studio',
      'создать',
      'подключить',
      'авторизация',
      'byok',
      'инструкция',
    ],
    content:
      'Чтобы подключить «БыстроШеф AI», перейдите в Google AI Studio (aistudio.google.com/apikey), нажмите «Create API key» и выберите новый формат Authorization API Key с префиксом AQ. Скопируйте ключ целиком, нажмите «Подключить AQ.-ключ» в шапке сайта и вставьте его в защищённое окно (НИКОГДА не отправляйте ключ в текст чата). Сервис выполнит live-проверку через gemini-3.5-flash-lite.',
  },
  {
    id: 'kb_legacy_aiza_blocked',
    title: 'Почему устаревшие ключи AIza... не поддерживаются',
    category: 'auth_key',
    keywords: ['aiza', 'старый', 'устаревший', 'формат', 'ошибка', 'legacy', 'не подходит', 'aq'],
    content:
      'Ключи формата AIza... относятся к устаревшему формату и жёстко блокируются на клиенте и сервере с кодом LEGACY_AIZA_KEY_UNSUPPORTED без отправки в сеть. Платформа использует нативный Interactions API и требует новый Auth-ключ Google AI Studio с префиксом AQ.',
  },
  {
    id: 'kb_zero_persistence_privacy',
    title: 'Безопасность ключей (Zero-Persistence) и приватность фото',
    category: 'privacy',
    keywords: [
      'безопасность',
      'приватность',
      'хранение',
      'логи',
      'забыть',
      'удалить',
      'sessionstorage',
      'indexeddb',
      'exif',
      'фото',
      'шифрование',
    ],
    content:
      'Ключ пользователя AQ. никогда не записывается в БД, файлы логов или телеметрию — на сервере он живёт только в RAM на время одного HTTP-запроса. В браузере по умолчанию ключ хранится в sessionStorage и удаляется при закрытии вкладки. Опция «Запомнить на устройстве» шифрует ключ с помощью AES-GCM 256-bit (неэкспортируемый CryptoKey в IndexedDB). Кнопка «Забыть ключ» мгновенно очищает sessionStorage, localStorage и IndexedDB. Фото продуктов сжимаются на клиенте до 1280px с удалением EXIF/GPS и не сохраняются на сервере.',
  },
  {
    id: 'kb_models_comparison',
    title: 'Модели Gemini 3.5 Flash-Lite, 3.6 Flash и 3.8 Flash, авто-роутинг и thinking_level',
    category: 'models',
    keywords: [
      'модель',
      'gemini',
      '3.5',
      '3.6',
      '3.8',
      'flash',
      'lite',
      'роутер',
      'авто',
      'thinking',
      'мышление',
      'fallback',
    ],
    content:
      'Платформа поддерживает ровно 3 модели через нативный @google/genai Interactions API: gemini-3.5-flash-lite (мгновенные ответы, экономия квоты, thinking_level от minimal до high), gemini-3.6-flash (баланс скорости, рецептов и фото, default thinking_level: medium) и gemini-3.8-flash (сложные диеты, 2+ аллергии, КБЖУ, многошаговые инструменты; минимальный thinking_level — low, значение minimal автоматически повышается до low). Модель gemini-3.5-flash не используется. В режиме «Авто» роутер сам выбирает модель; при 503 или таймауте >15с у 3.8 Flash срабатывает однократный fallback на 3.6 Flash.',
  },
  {
    id: 'kb_quota_and_errors',
    title: 'Ошибки API: 401/403, 429 квота, 503 перегрузка, 413 размер фото',
    category: 'errors',
    keywords: [
      '429',
      '401',
      '403',
      '503',
      '413',
      'квота',
      'лимит',
      'ошибка',
      'rate limit',
      'перегружена',
      'недействителен',
      'quota',
    ],
    content:
      'Коды ошибок: GEMINI_KEY_INVALID_OR_REVOKED (401/403) — перевыпустите AQ.-ключ в Google AI Studio; GEMINI_QUOTA_EXCEEDED (429) — исчерпан лимит RPM/RPD вашего проекта, автоповтор не выполняется, переключитесь на gemini-3.5-flash-lite; MODEL_OVERLOADED (503) — временная недоступность после fallback, нажмите «Повторить запрос»; PAYLOAD_TOO_LARGE (413) — загрузите фото до 5 МБ; PROXY_RATE_LIMITED (429) — подождите истечения таймера Retry-After (лимит прокси 30 req/мин, verify 10 req/мин).',
  },
  {
    id: 'kb_app_features',
    title: 'Функции «БыстроШеф AI»: рецепты, таймеры, порции, чат и тикеты',
    category: 'features',
    keywords: [
      'функции',
      'таймер',
      'порции',
      'пересчёт',
      'замена',
      'ингредиент',
      'фильтры',
      'тикет',
      'поддержка',
      'демо',
    ],
    content:
      'Возможности сайта: 1) Генератор 1–3 быстрых рецептов (5–30 мин) по тегам продуктов или фото холодильника. 2) 3 демо-рецепта без ключа. 3) Карточка рецепта с пересчётом порций, чек-листом «Есть у вас / Докупить» и встроенными таймерами со звуковым сигналом (Web Audio API). 4) AI Support Agent может напрямую фильтровать рецепты на лендинге, масштабировать порции, подсвечивать замены ингредиентов в открытом рецепте и формировать диагностический тикет без API-ключа.',
  },
  {
    id: 'kb_food_safety',
    title: 'Пищевая безопасность и работа с аллергенами',
    category: 'cooking',
    keywords: [
      'аллергия',
      'аллерген',
      'непереносимость',
      'глютен',
      'лактоза',
      'орехи',
      'соус',
      'безопасность',
      'диета',
    ],
    content:
      'При наличии аллергий (глютен, лактоза, яйца, орехи, рыба, соя, горчица) всегда проверяйте маркировку магазинных соусов, бульонных кубиков и полуфабрикатов на скрытые аллергены и следы перекрёстного загрязнения. При 2+ диетических ограничениях рекомендуется модель Gemini 3.8 Flash. Агент не даёт медицинских назначений.',
  },
];

export interface KnowledgeSearchResult {
  chunks: Array<{ id: string; title: string; content: string; score: number }>;
  summary: string;
}

export function searchKnowledgeBase(query: string, maxResults = 3): KnowledgeSearchResult {
  const normalized = query.toLowerCase().trim();
  if (!normalized) {
    const fallback = KNOWLEDGE_BASE.slice(0, maxResults).map((c) => ({
      id: c.id,
      title: c.title,
      content: c.content,
      score: 1,
    }));
    return {
      chunks: fallback,
      summary: `Загружены базовые разделы справки (${fallback.length})`,
    };
  }

  const tokens = normalized
    .split(/[\s,.;:!?()[\]"'«»/\\-]+/)
    .filter((t) => t.length >= 2);

  const scored = KNOWLEDGE_BASE.map((chunk) => {
    let score = 0;
    const haystack = `${chunk.title} ${chunk.content} ${chunk.keywords.join(' ')}`.toLowerCase();

    if (haystack.includes(normalized)) {
      score += 8;
    }

    for (const token of tokens) {
      if (chunk.keywords.some((kw) => kw.includes(token) || token.includes(kw))) {
        score += 4;
      }
      if (chunk.title.toLowerCase().includes(token)) {
        score += 3;
      }
      if (chunk.content.toLowerCase().includes(token)) {
        score += 1;
      }
    }

    return {
      id: chunk.id,
      title: chunk.title,
      content: chunk.content,
      score,
    };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);

  if (scored.length === 0) {
    return {
      chunks: [],
      summary: 'В базе знаний не найдено точных совпадений по запросу',
    };
  }

  return {
    chunks: scored,
    summary: `Найдено в базе знаний: ${scored[0].title}`,
  };
}
