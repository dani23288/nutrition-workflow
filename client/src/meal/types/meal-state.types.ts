import type { ReviewedMeal } from '../../../../shared/nutrition/nutrition.types';

export type CorrectionStatus = 'pending' | 'error';
type CorrectionStateByStatus = {
  pending: Record<never, never>;
  error: { message: string };
};
export type CorrectionState = {
  [Status in CorrectionStatus]: { status: Status } & CorrectionStateByStatus[Status];
}[CorrectionStatus];

export type SaveAttempt = { id: string; meal: ReviewedMeal };
export type SaveStatus = 'editing' | 'saving' | 'retry' | 'saved';
type SaveStateByStatus = {
  editing: { error?: string };
  saving: { attempt: SaveAttempt };
  retry: { attempt: SaveAttempt; error: string };
  saved: Record<never, never>;
};
export type SaveState = {
  [Status in SaveStatus]: { status: Status } & SaveStateByStatus[Status];
}[SaveStatus];
