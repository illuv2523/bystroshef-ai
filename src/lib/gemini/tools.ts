import { searchKnowledgeBase } from '../data/knowledgeBase';

export interface InteractionFunctionTool {
  type: 'function';
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export const SERVER_TOOL_NAMES = new Set(['search_knowledge_base']);

export const CLIENT_TOOL_NAMES = new Set([
  'filter_quick_recipes',
  'scale_recipe_servings',
  'substitute_ingredient',
  'create_support_ticket',
]);

export const AGENT_TOOL_DECLARATIONS: InteractionFunctionTool[] = [
  {
    type: 'function',
    name: 'search_knowledge_base',
    description:
      'Ищет точную информацию во встроенной базе знаний «БыстроШеф AI»: инструкция по AQ.-ключам, блокировка AIza, политика приватности Zero-Persistence, модели Gemini 3.5/3.6/3.8, коды ошибок и функции сайта.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Поисковый запрос на русском или английском языке.',
        },
      },
      required: ['query'],
    },
  },
  {
    type: 'function',
    name: 'filter_quick_recipes',
    description:
      'Обновляет фильтры в генераторе рецептов на лендинге, прокручивает экран к выдаче и запускает подбор рецептов.',
    parameters: {
      type: 'object',
      properties: {
        ingredients: {
          type: 'array',
          items: { type: 'string' },
          description: 'Список продуктов для фильтрации.',
        },
        maxTimeMinutes: {
          type: 'integer',
          description: 'Максимальное время приготовления (5–30 минут).',
        },
        dietTags: {
          type: 'array',
          items: {
            type: 'string',
            enum: [
              'vegetarian',
              'vegan',
              'gluten_free',
              'lactose_free',
              'high_protein',
              'low_calorie',
            ],
          },
        },
        equipment: {
          type: 'array',
          items: {
            type: 'string',
            enum: ['pan', 'pot', 'microwave', 'oven', 'blender', 'no_heat'],
          },
        },
      },
      required: ['ingredients'],
    },
  },
  {
    type: 'function',
    name: 'scale_recipe_servings',
    description:
      'Масштабирует количество порций и ингредиентов в открытой карточке рецепта пользователя.',
    parameters: {
      type: 'object',
      properties: {
        recipeId: {
          type: 'string',
          description: 'Идентификатор активного рецепта.',
        },
        targetServings: {
          type: 'integer',
          description: 'Целевое количество порций (от 1 до 12).',
        },
      },
      required: ['recipeId', 'targetServings'],
    },
  },
  {
    type: 'function',
    name: 'substitute_ingredient',
    description:
      'Подсвечивает и применяет замену ингредиента прямо в чек-листе активного рецепта с указанием пропорции.',
    parameters: {
      type: 'object',
      properties: {
        recipeId: {
          type: 'string',
          description: 'Идентификатор активного рецепта.',
        },
        originalIngredient: {
          type: 'string',
          description: 'Название исходного ингредиента, который нужно заменить.',
        },
        replacement: {
          type: 'string',
          description: 'Предложенная замена.',
        },
        ratioNote: {
          type: 'string',
          description: 'Краткая заметка о пропорции и нюансах вкуса/приготовления.',
        },
      },
      required: ['recipeId', 'originalIngredient', 'replacement', 'ratioNote'],
    },
  },
  {
    type: 'function',
    name: 'create_support_ticket',
    description:
      'Открывает предзаполненную карточку тикета поддержки с диагностическим отчётом (без API-ключа).',
    parameters: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          enum: ['key_issue', 'recipe_bug', 'ui_bug', 'other'],
          description: 'Категория обращения.',
        },
        summary: {
          type: 'string',
          description: 'Краткое описание проблемы пользователя.',
        },
        errorCode: {
          type: 'string',
          description: 'Код ошибки, если известен.',
        },
      },
      required: ['category', 'summary'],
    },
  },
];

export function isServerTool(name: string): boolean {
  return SERVER_TOOL_NAMES.has(name);
}

export function executeServerTool(
  name: string,
  args: Record<string, unknown>
): { output: Record<string, unknown>; summary: string } {
  if (name === 'search_knowledge_base') {
    const query = typeof args.query === 'string' ? args.query : '';
    const result = searchKnowledgeBase(query, 3);
    return {
      output: {
        query,
        results: result.chunks.map((c) => ({
          id: c.id,
          title: c.title,
          content: c.content,
        })),
      },
      summary: result.summary,
    };
  }

  return {
    output: { error: `Unknown server tool: ${name}` },
    summary: `Неизвестный серверный инструмент: ${name}`,
  };
}
