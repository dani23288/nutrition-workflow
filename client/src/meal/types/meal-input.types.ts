import type { MealEstimate } from '../../../../shared/meal/meal.types';
import type { AnalysisQuota } from '../../../../shared/diary/diary.types';
import type { CalculatedMeal, Nutrients } from '../../../../shared/nutrition/nutrition.types';

export type AnalysisError = { message: string; retryable: boolean };
export type IngredientField = 'name' | 'grams';
export type IngredientAnalysis = { name: string; nutritionPer100g: Nutrients | null };
export type IngredientNameChange = { index: number; name: string };
export type IngredientDraft = {
  original: MealEstimate['items'][number];
  analysis: IngredientAnalysis;
  name: string;
  grams: string;
};
export type ComposerSource = { kind: 'description'; text: string } | { kind: 'photo'; file: File };
export type PhotoProps = { photo?: File; disabled: boolean; onChange: (photo?: File) => void };
export type IngredientProps = {
  draft: IngredientDraft;
  item: CalculatedMeal['items'][number];
  index: number;
  onChange: (field: IngredientField, value: string) => void;
};
export type QuotaRead = { authorization: string; quota: AnalysisQuota | null };
