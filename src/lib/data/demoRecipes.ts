export interface RecipeIngredient {
  name: string;
  amount: string;
  inUserPantry: boolean;
  substitutedNote?: string;
}

export interface RecipeStep {
  stepNumber: number;
  instruction: string;
  timerSeconds?: number;
}

export type EquipmentId = 'pan' | 'pot' | 'microwave' | 'oven' | 'blender' | 'no_heat';
export type DietTagId =
  | 'vegetarian'
  | 'vegan'
  | 'gluten_free'
  | 'lactose_free'
  | 'high_protein'
  | 'low_calorie';

export interface Recipe {
  id: string;
  title: string;
  summary: string;
  totalTimeMinutes: number;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  difficulty: 'Очень легко' | 'Легко' | 'Средне';
  servings: number;
  caloriesPerServing: number;
  dietTags: DietTagId[];
  allergensWarning: string[];
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  quickTip: string;
  isDemo?: boolean;
}

export const DEMO_RECIPES: Recipe[] = [
  {
    id: 'rcp_shakshuka_fast_01',
    title: 'Быстрая шакшука с сыром на одной сковороде',
    summary: 'Сочная яичница в пряных томатах с тянущимся сыром за 12 минут.',
    totalTimeMinutes: 12,
    prepTimeMinutes: 3,
    cookTimeMinutes: 9,
    difficulty: 'Очень легко',
    servings: 2,
    caloriesPerServing: 320,
    dietTags: ['vegetarian', 'gluten_free'],
    allergensWarning: ['Яйца', 'Молочные продукты (сыр)'],
    ingredients: [
      { name: 'Яйца куриные', amount: '4 шт.', inUserPantry: true },
      { name: 'Помидоры', amount: '2 средних (250 г)', inUserPantry: true },
      { name: 'Сыр твёрдый', amount: '50 г', inUserPantry: true },
      { name: 'Зелёный лук', amount: '20 г', inUserPantry: true },
      { name: 'Масло оливковое', amount: '1 ст. л.', inUserPantry: false },
      { name: 'Соль, паприка и чёрный перец', amount: 'по вкусу', inUserPantry: false },
    ],
    steps: [
      {
        stepNumber: 1,
        instruction:
          'Нарежьте помидоры кубиками и выложите на разогретую сковороду с каплей масла. Тушите с щепоткой паприки и соли до лёгкого соуса.',
        timerSeconds: 180,
      },
      {
        stepNumber: 2,
        instruction:
          'Сделайте небольшие углубления в томатах, аккуратно вбейте яйца и посыпьте тёртым сыром.',
        timerSeconds: 60,
      },
      {
        stepNumber: 3,
        instruction:
          'Накройте сковороду крышкой и готовьте на среднем огне до схватывания белка, сохраняя желток мягким. Посыпьте зелёным луком.',
        timerSeconds: 300,
      },
    ],
    quickTip:
      'Если нет свежих помидоров, подойдут 2 ст. ложки томатной пасты, разведённые в 80 мл тёплой воды.',
    isDemo: true,
  },
  {
    id: 'rcp_mug_omelette_02',
    title: 'Пышный омлет со шпинатом и фетой в кружке',
    summary: 'Белковый завтрак в микроволновке за 7 минут без мытья сковородок.',
    totalTimeMinutes: 7,
    prepTimeMinutes: 3,
    cookTimeMinutes: 4,
    difficulty: 'Очень легко',
    servings: 1,
    caloriesPerServing: 260,
    dietTags: ['vegetarian', 'gluten_free', 'high_protein', 'low_calorie'],
    allergensWarning: ['Яйца', 'Молочные продукты (фета, молоко)'],
    ingredients: [
      { name: 'Яйца куриные', amount: '2 шт.', inUserPantry: true },
      { name: 'Молоко или вода', amount: '2 ст. л.', inUserPantry: true },
      { name: 'Свежий шпинат', amount: '30 г', inUserPantry: true },
      { name: 'Сыр фета', amount: '30 г', inUserPantry: false },
      { name: 'Щепотка соли и перца', amount: 'по вкусу', inUserPantry: false },
    ],
    steps: [
      {
        stepNumber: 1,
        instruction:
          'Взбейте вилкой яйца с молоком, солью и перцем прямо в большой керамической кружке (от 350 мл).',
        timerSeconds: 60,
      },
      {
        stepNumber: 2,
        instruction:
          'Крупно порвите шпинат и раскрошите фету, добавьте в кружку и слегка перемешайте.',
      },
      {
        stepNumber: 3,
        instruction:
          'Готовьте в микроволновке на 800 Вт, сделав паузу в середине, чтобы омлет пропёкся равномерно и остался воздушным.',
        timerSeconds: 150,
      },
    ],
    quickTip:
      'Смажьте стенки кружки каплей масла или сбрызните водой — после завтрака она отмоется за 5 секунд.',
    isDemo: true,
  },
  {
    id: 'rcp_tuna_avocado_toast_03',
    title: 'Тосты с тунцом, авокадо и лимоном без плиты',
    summary: 'Сытный перекус за 8 минут с высоким содержанием белка и омега-3.',
    totalTimeMinutes: 8,
    prepTimeMinutes: 8,
    cookTimeMinutes: 0,
    difficulty: 'Очень легко',
    servings: 2,
    caloriesPerServing: 350,
    dietTags: ['high_protein', 'lactose_free'],
    allergensWarning: ['Рыба (тунец)', 'Глютен (хлеб — замените на безглютеновые хлебцы при необходимости)'],
    ingredients: [
      { name: 'Тунец консервированный в собственном соку', amount: '1 банка (140 г)', inUserPantry: true },
      { name: 'Спелое авокадо', amount: '1 шт.', inUserPantry: true },
      { name: 'Цельнозерновой хлеб', amount: '4 ломтика', inUserPantry: true },
      { name: 'Сок лимона', amount: '1 ст. л.', inUserPantry: false },
      { name: 'Чёрный перец и хлопья чили', amount: 'по вкусу', inUserPantry: false },
    ],
    steps: [
      {
        stepNumber: 1,
        instruction:
          'Слейте жидкость с тунца. Мякоть авокадо разомните вилкой с лимонным соком и щепоткой соли.',
        timerSeconds: 120,
      },
      {
        stepNumber: 2,
        instruction:
          'Аккуратно вмешайте кусочки тунца в крем из авокадо, добавьте свежемолотый перец.',
      },
      {
        stepNumber: 3,
        instruction:
          'Подсушите хлеб в тостере (или используйте хрустящие хлебцы) и выложите начинку горкой.',
        timerSeconds: 90,
      },
    ],
    quickTip:
      'Для свежести добавьте тонкие кружочки огурца или немного дижонской горчицы — проверьте её состав при аллергии на горчицу.',
    isDemo: true,
  },
];

export const QUICK_INGREDIENT_CHIPS = [
  'Яйца',
  'Куриное филе',
  'Помидоры',
  'Сыр',
  'Макароны',
  'Авокадо',
] as const;

export interface QuickCategoryPreset {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  filters: {
    ingredients: string[];
    maxTimeMinutes: number;
    dietTags: DietTagId[];
    equipment: EquipmentId[];
  };
}

export const QUICK_CATEGORY_PRESETS: QuickCategoryPreset[] = [
  {
    id: 'breakfast_7min',
    title: 'Завтрак 7 мин',
    subtitle: 'Бодрое утро без суеты у плиты',
    badge: '≤ 7 мин',
    filters: {
      ingredients: ['Яйца', 'Сыр', 'Хлеб'],
      maxTimeMinutes: 10,
      dietTags: [],
      equipment: ['pan'],
    },
  },
  {
    id: 'one_pan',
    title: '1 сковорода',
    subtitle: 'Минимум посуды, максимум вкуса',
    badge: '1 посуда',
    filters: {
      ingredients: ['Куриное филе', 'Помидоры', 'Чеснок'],
      maxTimeMinutes: 20,
      dietTags: ['high_protein'],
      equipment: ['pan'],
    },
  },
  {
    id: 'microwave_only',
    title: 'Только микроволновка',
    subtitle: 'Идеально для офиса и общежития',
    badge: 'СВЧ',
    filters: {
      ingredients: ['Яйца', 'Шпинат', 'Сыр'],
      maxTimeMinutes: 10,
      dietTags: [],
      equipment: ['microwave'],
    },
  },
  {
    id: 'under_400_kcal',
    title: 'До 400 ккал',
    subtitle: 'Лёгкий ужин и баланс КБЖУ',
    badge: '≤ 400 ккал',
    filters: {
      ingredients: ['Тунец', 'Огурец', 'Авокадо'],
      maxTimeMinutes: 15,
      dietTags: ['low_calorie', 'high_protein'],
      equipment: ['no_heat'],
    },
  },
  {
    id: 'vegetarian',
    title: 'Вегетарианское',
    subtitle: 'Яркие блюда без мяса и рыбы',
    badge: 'Veggie',
    filters: {
      ingredients: ['Помидоры', 'Сыр', 'Макароны'],
      maxTimeMinutes: 15,
      dietTags: ['vegetarian'],
      equipment: ['pot'],
    },
  },
  {
    id: 'three_ingredients',
    title: 'Из 3 продуктов',
    subtitle: 'Когда холодильник почти пуст',
    badge: '3 ингр.',
    filters: {
      ingredients: ['Картофель', 'Яйца', 'Лук'],
      maxTimeMinutes: 15,
      dietTags: [],
      equipment: ['pan'],
    },
  },
];

export const EQUIPMENT_LABELS: Record<EquipmentId, string> = {
  pan: 'Сковорода',
  pot: 'Кастрюля',
  microwave: 'Микроволновка',
  oven: 'Духовка',
  blender: 'Блендер',
  no_heat: 'Без готовки',
};

export const DIET_TAG_LABELS: Record<DietTagId, string> = {
  vegetarian: 'Вегетарианское',
  vegan: 'Веган',
  gluten_free: 'Без глютена',
  lactose_free: 'Без лактозы',
  high_protein: 'Много белка',
  low_calorie: 'До 400 ккал',
};

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Почему мой старый ключ AIza... не принимается?',
    answer:
      '«БыстроШеф AI» работает исключительно через новый нативный протокол Gemini Interactions API и поддерживает только Authorization API Keys нового формата с префиксом AQ. из Google AI Studio. Устаревшие ключи AIza... блокируются до отправки в сеть — создайте новый ключ AQ. за 60 секунд по нашей инструкции выше.',
  },
  {
    question: 'Безопасно ли вводить свой AQ.-ключ на сайте?',
    answer:
      'Да. Мы придерживаемся политики Zero-Persistence: ваш ключ никогда не сохраняется на сервере, в базах данных или логах. По умолчанию он хранится только в sessionStorage вашей текущей вкладки браузера и исчезает при её закрытии. При желании вы можете включить шифрование AES-GCM на устройстве (с неэкспортируемым CryptoKey в IndexedDB) и удалить ключ в 1 клик кнопкой «Забыть ключ».',
  },
  {
    question: 'В чём разница между Gemini 3.5 Flash-Lite, 3.6 Flash и 3.8 Flash?',
    answer:
      'Gemini 3.5 Flash-Lite — самая быстрая и экономичная модель для мгновенных вопросов и проверки ключа. Gemini 3.6 Flash — оптимальный выбор для ежедневного подбора рецептов и распознавания фото продуктов. Gemini 3.8 Flash предназначена для сложных задач: 2+ аллергии или диетические ограничения, строгий расчёт КБЖУ и многошаговый диалог с инструментами. В режиме «Авто» роутер сам подбирает подходящую модель.',
  },
  {
    question: 'Что делать, если появилась ошибка 429 (превышена квота)?',
    answer:
      'Ошибка 429 означает, что исчерпан минутный или суточный лимит вашего проекта в Google AI Studio. Мы не делаем скрытых повторов, чтобы не тратить вашу квоту. Нажмите кнопку «Переключиться на Gemini 3.5 Flash-Lite» в уведомлении или подождите минуту и повторите запрос.',
  },
  {
    question: 'Сохраняются ли загруженные фотографии моего холодильника?',
    answer:
      'Нет. Перед отправкой браузер сжимает фото через Canvas (до 1280 px) и полностью удаляет EXIF-метаданные, включая GPS-координаты. На сервере изображение обрабатывается только в оперативной памяти, не записывается на диск и сразу передаётся в Gemini API.',
  },
  {
    question: 'Можно ли протестировать сервис без API-ключа?',
    answer:
      'Да! На главной странице сразу доступны 3 интерактивных демо-рецепта с пересчётом порций, чек-листом ингредиентов и встроенными кухонными таймерами. Для генерации персональных рецептов по вашим продуктам, фото и общения с AI Support Agent потребуется подключить ваш AQ.-ключ.',
  },
];
