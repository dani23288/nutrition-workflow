import type { AnalysisQuota } from '../../../shared/diary/diary.types';
import type { Ingredient } from '../../../shared/meal/meal.types';
import type { CalculatedMeal, Nutrients, ReviewedMeal } from '../../../shared/nutrition/nutrition.types';
import type { modes } from './meal.consts';

export type Mode = typeof modes[number];
export type AnalysisError = { message: string; retryable: boolean };
export type CorrectionStatus = 'pending' | 'error';
type CorrectionStateByStatus = {
  pending: {};
  error: { message: string };
};
export type CorrectionState = {
  [Status in CorrectionStatus]: { status: Status } & CorrectionStateByStatus[Status];
}[CorrectionStatus];
export type IngredientField = 'name' | 'grams';
export type IngredientAnalysis = { name: string; nutritionPer100g: Nutrients | null };
export type IngredientNameChange = { index: number; name: string };
export type IngredientDraft = {
  original: Ingredient;
  analysis: IngredientAnalysis;
  name: string;
  grams: string;
};
export type QuotaRead = { authorization: string; quota: AnalysisQuota | null };
export type SaveAttempt = { id: string; meal: ReviewedMeal };
export type SaveStatus = 'editing' | 'saving' | 'retry' | 'saved';
type SaveStateByStatus = {
  editing: { error?: string };
  saving: { attempt: SaveAttempt };
  retry: { attempt: SaveAttempt; error: string };
  saved: {};
};
export type SaveState = {
  [Status in SaveStatus]: { status: Status } & SaveStateByStatus[Status];
}[SaveStatus];

type WorkflowControls = { locked: boolean; clear: () => void };
export type MealInputProps = WorkflowControls & {
  busy: boolean;
  analyze: (input: string | File) => Promise<void>;
  error: AnalysisError | undefined;
};
type ReviewControls = WorkflowControls & {
  save: () => Promise<void>;
  editIngredient: (index: number, field: IngredientField, value: string) => void;
  reAnalyze: () => Promise<void>;
  draft: readonly IngredientDraft[];
  saveState: SaveState;
  correction: CorrectionState | undefined;
  canReanalyze: boolean;
  namesValid: boolean;
};
export type Workflow = MealInputProps & ReviewControls & {
  review: CalculatedMeal | undefined;
  quota: AnalysisQuota | null | undefined;
};
export type ReviewProps = ReviewControls & { review: CalculatedMeal; signedIn: boolean };
export type IngredientProps = {
  draft: IngredientDraft;
  item: CalculatedMeal['items'][number];
  onChange: (field: IngredientField, value: string) => void;
};
export type PhotoProps = { photo?: File; onChange: (photo?: File) => void };
