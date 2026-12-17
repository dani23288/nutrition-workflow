import type { AnalysisQuota } from '../../../../shared/diary/diary.types';
import type { CalculatedMeal } from '../../../../shared/nutrition/nutrition.types';
import type { AnalysisError, IngredientDraft, IngredientField } from './meal-input.types';
import type { CorrectionState, SaveState } from './meal-state.types';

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
