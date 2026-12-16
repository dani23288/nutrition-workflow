import type { Meal } from '../../../shared/meal/meal.types';
import { mealSchema } from '../../../shared/meal/meal.schema';

export function parseMeal(json: string, text?: string): Meal | null {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return null;
  }
  const result = mealSchema.safeParse(value);
  if (!result.success) return null;

  for (const food of result.data.items) {
    // Only unknown portions can omit the weight. Zero grams would incorrectly
    // make a missing portion contribute zero calories to a future meal total.
    if ((food.grams === null) !== (food.amountSource === 'unknown')) return null;
    // Photos have no user-stated weights. For text, require a verbatim phrase
    // so the UI can show exactly which part of the description produced this item.
    if (text === undefined) {
      if (food.originalText !== null || food.amountSource === 'stated') return null;
    } else if (!food.originalText || !text.includes(food.originalText)) {
      return null;
    }
  }

  const items = result.data.items.map(food => {
    let clarificationQuestion = null;
    if (food.grams === null) {
      clarificationQuestion = `How many grams of ${food.name} did you have?`;
    } else if (food.confidence === 'low') {
      clarificationQuestion = `Does ${food.grams} g of ${food.name} look right?`;
    }
    return { ...food, needsClarification: clarificationQuestion !== null, clarificationQuestion };
  });
  return { items };
}
