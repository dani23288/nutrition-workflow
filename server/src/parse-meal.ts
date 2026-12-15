import { mealSchema, type Meal } from './meal.schema';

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

  // The server decides when to ask for clarification, even if the model is
  // confident about the food itself but has no evidence for the portion.
  return {
    items: result.data.items.map(food => ({
      ...food,
      needsClarification: food.grams === null || food.confidence === 'low',
    })),
  };
}
