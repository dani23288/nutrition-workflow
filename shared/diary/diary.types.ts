import type { z } from 'zod';
import type { analysisQuotaSchema, diarySchema, savedMealSchema } from './diary.schema';

export type SavedMeal = z.infer<typeof savedMealSchema>;
export type DiaryMeals = z.infer<typeof diarySchema>;
export type AnalysisQuota = z.infer<typeof analysisQuotaSchema>;
