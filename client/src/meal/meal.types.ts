import type { Ingredient, MealEstimate } from '../../../shared/meal/meal.types';
import type { CalculatedMeal } from '../../../shared/nutrition/nutrition.types';
import type { modes } from './meal.consts';
import type { useMealAnalysis } from './useMealAnalysis';

export type Mode = typeof modes[number];
export type AnalysisError = { message: string; retryable: boolean };
export type SaveState =
  | { status: 'editing'; error?: string }
  | { status: 'saving'; id: string }
  | { status: 'retry'; id: string; error: string }
  | { status: 'saved' };

export type Workflow = ReturnType<typeof useMealAnalysis>;
export type MealInputProps = Pick<Workflow, 'locked' | 'busy' | 'analyze' | 'clear' | 'error'>;
export type ReviewProps = Pick<Workflow, 'save' | 'changeAmount' | 'clear' | 'grams' | 'saveState' | 'locked'>
  & { estimate: MealEstimate; signedIn: boolean };
export type IngredientProps = {
  original: Ingredient;
  item: CalculatedMeal['items'][number];
  grams: string;
  onChange: (value: string) => void;
};
export type PhotoProps = { photo?: File; onChange: (photo?: File) => void };
