import { z } from 'zod';

const item = z.strictObject({
  name: z.string().trim().min(1).max(160),
  originalText: z.string().trim().min(1).max(2000).nullable(),
  grams: z.number().positive().nullable(),
  amountSource: z.enum(['stated', 'estimated', 'unknown']),
  confidence: z.enum(['high', 'medium', 'low']),
});

const meal = z.strictObject({ items: z.array(item).max(40) });

// Derive the schema sent to Gemini from the same Zod definition we use to
// validate replies. Both text and photo requests share this contract.
const { $schema, ...responseJsonSchema } = z.toJSONSchema(meal, {
  override({ jsonSchema }) {
    // Gemini rejected the 40-item bound as too complex in a live request.
    // Keep size and numeric limits in Zod while simplifying the provider schema.
    delete jsonSchema.maxItems;
    delete jsonSchema.minLength;
    delete jsonSchema.maxLength;
    delete jsonSchema.exclusiveMinimum;
  },
});
export { responseJsonSchema };

export function parseMeal(json: string, text?: string) {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return null;
  }
  const result = meal.safeParse(value);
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
