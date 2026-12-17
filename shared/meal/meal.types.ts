import type { z } from 'zod';
import type { analysisQuotaSchema, correctionRequestSchema, descriptionSchema, estimateSchema } from './meal.schema';

export type MealEstimate = z.infer<typeof estimateSchema>;
export type Ingredient = Omit<MealEstimate['items'][number], 'nutrition'>;
export type Meal = { items: Ingredient[] };
export type CorrectionRequest = z.infer<typeof correctionRequestSchema>;
export type AnalysisQuota = z.infer<typeof analysisQuotaSchema>;
export type MealInput =
  | z.infer<typeof descriptionSchema>
  | { inlineData: { mimeType: string; data: string } };
