import type { AnalysisQuota, SavedMeal } from '../../../../shared/diary/diary.types';
import type { CalculatedMeal } from '../../../../shared/nutrition/nutrition.types';
import type { useMealInput } from '../hooks/useMealInput';
import type { AnalysisError, IngredientDraft, IngredientField } from './meal-input.types';
import type { CorrectionState, SaveState } from './meal-state.types';

type AnalysisControls = {
  busy: boolean;
  analyze: (input: string | File) => Promise<boolean>;
  error: AnalysisError | undefined;
  clearError: () => void;
};
export type ComposerProps = Pick<AnalysisControls, 'busy' | 'error'> & {
  composer: ReturnType<typeof useMealInput>;
  analyze: (input: string | File) => Promise<void>;
  quotaReached: boolean;
};
export type SavedReview = { meal: SavedMeal; hasUnsavedEdits: boolean };
type ReviewControls = {
  locked: boolean;
  clear: () => void;
  save: () => Promise<SavedReview | undefined>;
  editIngredient: (index: number, field: IngredientField, value: string) => void;
  reAnalyze: () => Promise<void>;
  draft: readonly IngredientDraft[];
  saveState: SaveState;
  correction: CorrectionState | undefined;
  canReanalyze: boolean;
  namesValid: boolean;
};
export type Workflow = AnalysisControls & ReviewControls & {
  review: CalculatedMeal | undefined;
  quota: AnalysisQuota | null | undefined;
  refreshQuota: () => void;
};
export type ReviewProps = Omit<ReviewControls, 'save' | 'clear'> & {
  review: CalculatedMeal;
  save: () => Promise<void>;
  back: () => void;
};
