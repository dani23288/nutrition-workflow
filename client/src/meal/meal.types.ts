import type { AnalysisQuota, Ingredient } from '../../../shared/meal/meal.types';
import type { CalculatedMeal, ReviewedMeal } from '../../../shared/nutrition/nutrition.types';
import type { modes } from './meal.consts';
import type { useMealAnalysis } from './useMealAnalysis';

export type Mode = typeof modes[number];
export type AnalysisError = { message: string; retryable: boolean };
export type CorrectionState =
  | { status: 'pending' }
  | { status: 'error'; message: string };
export type IngredientDraft = {
  original: Ingredient;
  analysis: Pick<Ingredient, 'name' | 'nutritionPer100g'>;
  name: string;
  grams: string;
};
export type QuotaRead = { authorization: string; quota: AnalysisQuota | null };
export type SaveState =
  | { status: 'editing'; error?: string }
  | { status: 'saving' }
  | { status: 'retry'; id: string; meal: ReviewedMeal; error: string }
  | { status: 'saved' };

export type Workflow = ReturnType<typeof useMealAnalysis>;
export type MealInputProps = Pick<Workflow, 'locked' | 'busy' | 'analyze' | 'clear' | 'error'>;
export type ReviewProps = Pick<Workflow, 'save' | 'editIngredient' | 'reanalyze' | 'clear' | 'draft'
  | 'saveState' | 'locked' | 'correction' | 'canReanalyze' | 'namesValid'>
  & { review: CalculatedMeal; signedIn: boolean };
export type IngredientProps = {
  draft: IngredientDraft;
  item: CalculatedMeal['items'][number];
  onChange: (field: 'name' | 'grams', value: string) => void;
};
export type PhotoProps = { photo?: File; onChange: (photo?: File) => void };
