import { useRef, useState } from 'react';
import { calculateNutrition } from '../../../../shared/nutrition/nutrition.utils';
import { analyzeMeal, MealError, reAnalyzeFoods, saveReviewedMealRequest } from '../../api/meal-api';
import { retryable } from '../../api/meal-api.utils';
import type { Diary } from '../../diary/diary.types';
import { labels } from '../consts/meal.consts';
import type { AnalysisError, CorrectionState, IngredientDraft, IngredientField, SaveState, Workflow } from '../types/meal.types';
import { applyIngredientEstimates, findIngredientNameChanges, hasValidIngredientName, reviewedItems, toIngredientDrafts } from '../utils/meal.utils';
import { useMealQuota } from './useMealQuota';

export function useMealAnalysis({ authorization, refresh, signOut }: Diary): Workflow {
  const { quota, refreshQuota } = useMealQuota(authorization);
  const [draft, setDraft] = useState<IngredientDraft[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AnalysisError>();
  const [correction, setCorrection] = useState<CorrectionState>();
  const [saveState, setSaveState] = useState<SaveState>({ status: 'editing' });
  const pending = useRef(false);
  const locked = saveState.status === 'saving' || saveState.status === 'retry' || correction?.status === 'pending';
  const items = reviewedItems(draft);
  const review = items.length ? calculateNutrition(items) : undefined;
  const changes = findIngredientNameChanges(draft);
  const namesValid = draft.every(hasValidIngredientName);
  const canReanalyze = !locked && namesValid && changes.length > 0;

  function clear(): void {
    if (pending.current || locked) return;
    setError(undefined);
    setDraft([]);
    setCorrection(undefined);
    setSaveState({ status: 'editing' });
  }

  function editIngredient(index: number, field: IngredientField, value: string): void {
    if (locked || pending.current) return;
    setDraft(current => current.map((item, position) => position === index ? { ...item, [field]: value } : item));
    if (field === 'name') setCorrection(undefined);
    setSaveState({ status: 'editing' });
  }

  async function runAnalysisRequest(requestAnalysis: () => Promise<void>, onError: (error: unknown) => void): Promise<void> {
    pending.current = true;
    try {
      await requestAnalysis();
    } catch (problem) {
      if (problem instanceof MealError && problem.status === 401) signOut();
      onError(problem);
    } finally {
      pending.current = false;
      refreshQuota();
    }
  }

  async function analyze(input: string | File): Promise<void> {
    if (locked || pending.current) return;
    clear();
    setBusy(true);
    await runAnalysisRequest(async () => {
      const result = await analyzeMeal(authorization, input);
      setDraft(toIngredientDrafts(result));
    }, problem => {
      if (problem instanceof MealError) {
        setError({ message: problem.message, retryable: retryable(problem.status) });
      } else {
        setError({ message: labels.analysisFailed, retryable: true });
      }
    });
    setBusy(false);
  }

  async function reAnalyze(): Promise<void> {
    if (!canReanalyze || pending.current) return;
    setCorrection({ status: 'pending' });
    await runAnalysisRequest(async () => {
      const { nutritionPer100g } = await reAnalyzeFoods(authorization, { names: changes.map(change => change.name) });
      if (nutritionPer100g.length !== changes.length) throw new Error(labels.correctionFailed);
      setDraft(applyIngredientEstimates(draft, changes, nutritionPer100g));
      setCorrection(undefined);
    }, problem => {
      const message = problem instanceof MealError ? problem.message : labels.correctionFailed;
      setCorrection({ status: 'error', message });
    });
  }

  async function saveReviewedMeal(): Promise<void> {
    if (!authorization || !review?.totals || !namesValid || pending.current) return;
    if (saveState.status !== 'editing' && saveState.status !== 'retry') return;
    const attempt = saveState.status === 'retry' ? saveState.attempt : { id: crypto.randomUUID(), meal: { items } };
    pending.current = true;
    setSaveState({ status: 'saving', attempt });
    try {
      await saveReviewedMealRequest(authorization, attempt.id, attempt.meal);
      setSaveState({ status: 'saved' });
      void refresh();
    } catch (problem) {
      const error = problem instanceof MealError ? problem.message : labels.saveFailed;
      if (problem instanceof MealError && problem.status === 401) signOut();
      if (problem instanceof MealError && [400, 422].includes(problem.status)) {
        setSaveState({ status: 'editing', error });
      } else {
        setSaveState({ status: 'retry', attempt, error });
      }
    } finally {
      pending.current = false;
    }
  }

  return {
    draft, review, busy, error, correction, canReanalyze, namesValid, quota,
    saveState, locked, analyze, editIngredient, reAnalyze, save: saveReviewedMeal, clear,
  };
}
