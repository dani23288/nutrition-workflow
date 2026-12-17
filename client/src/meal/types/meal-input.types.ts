import type { Ingredient } from '../../../../shared/meal/meal.types';
import type { AnalysisQuota } from '../../../../shared/diary/diary.types';
import type { CalculatedMeal, Nutrients } from '../../../../shared/nutrition/nutrition.types';
import type { modes } from '../consts/meal.consts';

export type Mode = typeof modes[number];
export type AnalysisError = { message: string; retryable: boolean };
export type IngredientField = 'name' | 'grams';
export type IngredientAnalysis = { name: string; nutritionPer100g: Nutrients | null };
export type IngredientNameChange = { index: number; name: string };
export type IngredientDraft = {
  original: Ingredient;
  analysis: IngredientAnalysis;
  name: string;
  grams: string;
};
export type PhotoProps = { photo?: File; onChange: (photo?: File) => void };
export type IngredientProps = {
  draft: IngredientDraft;
  item: CalculatedMeal['items'][number];
  onChange: (field: IngredientField, value: string) => void;
};
export type QuotaRead = { authorization: string; quota: AnalysisQuota | null };
