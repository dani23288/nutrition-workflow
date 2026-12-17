import type { ReviewedMeal } from '../../../../shared/nutrition/nutrition.types';

export type CorrectionState = { status: 'pending' } | { status: 'error'; message: string };
export type SaveAttempt = { id: string; meal: ReviewedMeal };
export type SaveState =
  | { status: 'editing'; error?: string }
  | { status: 'saving'; attempt: SaveAttempt }
  | { status: 'retry'; attempt: SaveAttempt; error: string };
