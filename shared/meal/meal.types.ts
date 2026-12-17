import type { z } from 'zod';
import type { correctionRequestSchema, correctionResponseSchema, descriptionSchema, estimateSchema } from './meal.schema';

export type MealEstimate = z.infer<typeof estimateSchema>;
export type Ingredient = Omit<MealEstimate['items'][number], 'nutrition'>;
export type Meal = { items: Ingredient[] };
export type CorrectionRequest = z.infer<typeof correctionRequestSchema>;
export type CorrectionResponse = z.infer<typeof correctionResponseSchema>;
export type MealInput =
  | z.infer<typeof descriptionSchema>
  | { inlineData: { mimeType: string; data: string } };
