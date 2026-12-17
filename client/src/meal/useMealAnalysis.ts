import { useRef, useState } from 'react';
import { calculateNutrition } from '../../../shared/nutrition/nutrition.utils';
import { analyzeMeal, MealError, reanalyzeFoods, saveMeal } from '../api/meal-api';
import { retryable } from '../api/meal-api.utils';
import type { Diary } from '../diary/diary.types';
import { labels } from './meal.consts';
import type { AnalysisError, CorrectionState, IngredientDraft, SaveState } from './meal.types';
import { applyCorrections, changedNames, ingredientDrafts, reviewedItems, validName } from './meal.utils';
import { useMealQuota } from './useMealQuota';

export function useMealAnalysis({ authorization, refresh, signOut }: Diary) {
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
  const changes = changedNames(draft);
  const namesValid = draft.every(validName);
  const canReanalyze = !locked && namesValid && changes.size > 0;

  function clear() {
    if (pending.current || locked) return;
    setError(undefined);
    setDraft([]);
    setCorrection(undefined);
    setSaveState({ status: 'editing' });
  }

  function editIngredient(index: number, field: 'name' | 'grams', value: string) {
    if (locked || pending.current) return;
    setDraft(current => current.map((item, position) => position === index ? { ...item, [field]: value } : item));
    if (field === 'name') setCorrection(undefined);
    setSaveState({ status: 'editing' });
  }

  async function analyze(input: string | File) {
    if (locked || pending.current) return;
    clear();
    pending.current = true;
    setBusy(true);
    try {
      const result = await analyzeMeal(authorization, input);
      setDraft(ingredientDrafts(result));
    } catch (problem) {
      if (problem instanceof MealError) {
        if (problem.status === 401) signOut();
        setError({ message: problem.message, retryable: retryable(problem.status) });
      } else {
        setError({ message: labels.analysisFailed, retryable: true });
      }
    } finally {
      pending.current = false;
      setBusy(false);
      refreshQuota();
    }
  }

  async function reanalyze() {
    if (!canReanalyze || pending.current) return;
    pending.current = true;
    setCorrection({ status: 'pending' });
    try {
      const { nutritionPer100g } = await reanalyzeFoods(authorization, { names: [...changes.values()] });
      if (nutritionPer100g.length !== changes.size) throw new Error(labels.correctionFailed);
      setDraft(applyCorrections(draft, changes, nutritionPer100g));
      setCorrection(undefined);
    } catch (problem) {
      if (problem instanceof MealError && problem.status === 401) signOut();
      const message = problem instanceof MealError ? problem.message : labels.correctionFailed;
      setCorrection({ status: 'error', message });
    } finally {
      pending.current = false;
      refreshQuota();
    }
  }

  async function save() {
    if (!authorization || !review?.totals || !namesValid || pending.current) return;
    if (saveState.status !== 'editing' && saveState.status !== 'retry') return;
    const id = saveState.status === 'retry' ? saveState.id : crypto.randomUUID();
    const meal = saveState.status === 'retry' ? saveState.meal : { items };
    pending.current = true;
    setSaveState({ status: 'saving' });
    try {
      await saveMeal(authorization, id, meal);
      setSaveState({ status: 'saved' });
      void refresh();
    } catch (problem) {
      const error = problem instanceof MealError ? problem.message : labels.saveFailed;
      if (problem instanceof MealError && problem.status === 401) signOut();
      if (problem instanceof MealError && [400, 422].includes(problem.status)) {
        setSaveState({ status: 'editing', error });
      } else {
        setSaveState({ status: 'retry', id, meal, error });
      }
    } finally {
      pending.current = false;
    }
  }

  return {
    draft, review, busy, error, correction, canReanalyze, namesValid, quota,
    saveState, locked, analyze, editIngredient, reanalyze, save, clear,
  };
}
