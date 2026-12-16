import { maxItems, maxNameLength } from '../meal/meal.consts';
import { z } from 'zod';
const nonnegative = z.number().nonnegative();
export const nutrientsSchema = z.strictObject({
  kcal: nonnegative,
  protein: nonnegative,
  carbs: nonnegative,
  fat: nonnegative,
});

export const nutritionItemSchema = z.strictObject({
  name: z.string().trim().min(1).max(maxNameLength),
  grams: z.number().positive().nullable(),
  nutritionPer100g: nutrientsSchema.nullable(),
});

export const reviewedMealSchema = z.strictObject({
  items: z.array(nutritionItemSchema).min(1).max(maxItems),
});
