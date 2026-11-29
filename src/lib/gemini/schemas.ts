import { z } from 'zod';

export const ImagePayloadSchema = z.object({
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  base64Data: z.string().min(1).max(7_000_000), // <= 5 МБ бинарного файла
});

export const EquipmentEnum = z.enum([
  'pan',
  'pot',
  'microwave',
  'oven',
  'blender',
  'no_heat',
]);

export const DietTagEnum = z.enum([
  'vegetarian',
  'vegan',
  'gluten_free',
  'lactose_free',
  'high_protein',
  'low_calorie',
]);

export const ModelModeEnum = z.enum([
  'auto',
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.8-flash',
]);

export const ThinkingLevelEnum = z.enum(['minimal', 'low', 'medium', 'high']);

export const GenerateRecipesRequestSchema = z
  .object({
    ingredients: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
    image: ImagePayloadSchema.optional(),
    maxTimeMinutes: z.number().int().min(5).max(30).default(20),
    servings: z.number().int().min(1).max(12).default(2),
    equipment: z.array(EquipmentEnum).default([]),
    dietTags: z.array(DietTagEnum).default([]),
    allergies: z.array(z.string().trim().min(1).max(50)).max(10).default([]),
    modelMode: ModelModeEnum.default('auto'),
    thinkingLevel: ThinkingLevelEnum.optional(),
  })
  .refine((data) => data.ingredients.length > 0 || Boolean(data.image), {
    message: 'Укажите хотя бы один продукт или загрузите фото.',
  });

export type GenerateRecipesRequest = z.infer<typeof GenerateRecipesRequestSchema>;

export const AgentMessageSchema = z.object({
  role: z.enum(['user', 'model']),
  text: z.string().max(8000),
  image: ImagePayloadSchema.optional(),
});

export const AgentStreamRequestSchema = z.object({
  messages: z
    .array(AgentMessageSchema)
    .min(1)
    .max(40)
    .refine((msgs) => msgs[msgs.length - 1].role === 'user', {
      message:
        'Последнее сообщение должно принадлежать роли user (prefilled model turns запрещены).',
    }),
  modelMode: ModelModeEnum.default('auto'),
  thinkingLevel: ThinkingLevelEnum.optional(),
  activeContext: z
    .object({
      activeRecipeId: z.string().max(120).optional(),
      activeRecipeSnapshot: z.unknown().optional(),
      currentFilters: z
        .object({
          ingredients: z.array(z.string().max(60)).max(30),
          maxTimeMinutes: z.number().int().min(5).max(60),
          dietTags: z.array(z.string().max(40)).max(10),
          allergies: z.array(z.string().max(50)).max(10).optional(),
        })
        .optional(),
    })
    .optional(),
});

export type AgentStreamRequest = z.infer<typeof AgentStreamRequestSchema>;

export const GeneratedRecipeIngredientSchema = z.object({
  name: z.string().min(1),
  amount: z.string().min(1),
  inUserPantry: z.boolean(),
});

export const GeneratedRecipeStepSchema = z.object({
  stepNumber: z.number().int().min(1),
  instruction: z.string().min(1),
  timerSeconds: z.number().int().min(10).max(3600).optional(),
});

export const GeneratedRecipeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  totalTimeMinutes: z.number().int().min(1).max(45),
  prepTimeMinutes: z.number().int().min(0).max(30),
  cookTimeMinutes: z.number().int().min(0).max(35),
  difficulty: z.enum(['Очень легко', 'Легко', 'Средне']).default('Очень легко'),
  servings: z.number().int().min(1).max(12),
  caloriesPerServing: z.number().int().min(20).max(2500),
  dietTags: z.array(DietTagEnum).default([]),
  allergensWarning: z.array(z.string()).default([]),
  ingredients: z.array(GeneratedRecipeIngredientSchema).min(1),
  steps: z.array(GeneratedRecipeStepSchema).min(1),
  quickTip: z.string().min(1),
});

export const GeneratedRecipesModelOutputSchema = z.object({
  detectedIngredientsFromPhoto: z.array(z.string()).default([]),
  recipes: z.array(GeneratedRecipeSchema).min(1).max(3),
});

export const RECIPES_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['detectedIngredientsFromPhoto', 'recipes'],
  properties: {
    detectedIngredientsFromPhoto: {
      type: 'array',
      description: 'Список продуктов, распознанных на загруженном фото (или пустой массив, если фото не было).',
      items: { type: 'string' },
    },
    recipes: {
      type: 'array',
      description: 'От 1 до 3 быстрых рецептов на русском языке.',
      minItems: 1,
      maxItems: 3,
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'id',
          'title',
          'summary',
          'totalTimeMinutes',
          'prepTimeMinutes',
          'cookTimeMinutes',
          'difficulty',
          'servings',
          'caloriesPerServing',
          'dietTags',
          'allergensWarning',
          'ingredients',
          'steps',
          'quickTip',
        ],
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          summary: { type: 'string' },
          totalTimeMinutes: { type: 'integer' },
          prepTimeMinutes: { type: 'integer' },
          cookTimeMinutes: { type: 'integer' },
          difficulty: { type: 'string', enum: ['Очень легко', 'Легко', 'Средне'] },
          servings: { type: 'integer' },
          caloriesPerServing: { type: 'integer' },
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
          allergensWarning: {
            type: 'array',
            items: { type: 'string' },
          },
          ingredients: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['name', 'amount', 'inUserPantry'],
              properties: {
                name: { type: 'string' },
                amount: { type: 'string' },
                inUserPantry: { type: 'boolean' },
              },
            },
          },
          steps: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['stepNumber', 'instruction'],
              properties: {
                stepNumber: { type: 'integer' },
                instruction: { type: 'string' },
                timerSeconds: { type: 'integer' },
              },
            },
          },
          quickTip: { type: 'string' },
        },
      },
    },
  },
} as const;
