import type { Meal } from '../../../shared/meal/meal.types';
import { mealSchema } from '../../../shared/meal/meal.schema';
import type { Nutrients } from '../../../shared/nutrition/nutrition.types';
import { correctionReplySchema } from './extraction.schema';

function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function parseMeal(json: string, text?: string): Meal | null {
  const result = mealSchema.safeParse(parseJson(json));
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

export function parseCorrection(json: string, names: readonly string[]): Nutrients[] | null {
  const result = correctionReplySchema.safeParse(parseJson(json));
  if (!result.success || result.data.items.length !== names.length) return null;

  const byIndex = new Map(result.data.items.map(item => [item.index, item]));
  const estimates: Nutrients[] = [];
  for (const [index, name] of names.entries()) {
    const item = byIndex.get(index);
    if (!item || item.name !== name || !item.nutritionPer100g) return null;
    estimates.push(item.nutritionPer100g);
  }
  return estimates;
}
