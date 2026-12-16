import type { z } from 'zod';
import type { nutritionItemSchema, nutrientsSchema, reviewedMealSchema } from './nutrition.schema';

export type ReviewedMeal = z.infer<typeof reviewedMealSchema>;
export type NutritionItemInput = z.infer<typeof nutritionItemSchema>;

export type Nutrients = z.infer<typeof nutrientsSchema>;

export type CalculatedMeal<Item = NutritionItemInput> = {
  items: (Item & { nutrition: Nutrients | null })[];
  totals: Nutrients | null;
};
