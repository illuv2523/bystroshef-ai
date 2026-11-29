const ruPluralRules = new Intl.PluralRules('ru');

export interface RuPluralForms {
  one: string;
  few: string;
  many: string;
}

/**
 * Склоняет русские существительные через Intl.PluralRules('ru').
 * Пример: pluralizeRu(2, { one: 'порция', few: 'порции', many: 'порций' }) -> '2 порции'
 */
export function pluralizeRu(count: number, forms: RuPluralForms): string {
  const category = ruPluralRules.select(Math.abs(count));
  if (category === 'one') return `${count} ${forms.one}`;
  if (category === 'few') return `${count} ${forms.few}`;
  return `${count} ${forms.many}`;
}

export const RU_FORMS = {
  servings: { one: 'порция', few: 'порции', many: 'порций' },
  minutes: { one: 'минута', few: 'минуты', many: 'минут' },
  ingredients: { one: 'продукт', few: 'продукта', many: 'продуктов' },
  recipes: { one: 'рецепт', few: 'рецепта', many: 'рецептов' },
  steps: { one: 'шаг', few: 'шага', many: 'шагов' },
} as const;
