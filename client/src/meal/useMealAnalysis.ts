import { useRef, useState } from 'react';
import type { MealEstimate } from '../../../shared/meal/meal.types';
import { analyzeMeal, MealError, saveMeal } from '../api/meal-api';
import { retryable } from '../api/meal-api.utils';
import type { Diary } from '../diary/diary.types';
import { labels } from './meal.consts';
import type { AnalysisError, SaveState } from './meal.types';
import { reviewedItems } from './meal.utils';

export function useMealAnalysis({ authorization, refresh, signOut }: Diary) {
  const [estimate, setEstimate] = useState<MealEstimate>();
  const [grams, setGrams] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AnalysisError>();
  const [saveState, setSaveState] = useState<SaveState>({ status: 'editing' });
  const pending = useRef(false);
  const locked = saveState.status === 'saving' || saveState.status === 'retry';

  function clear() {
    if (pending.current || locked) return;
    setError(undefined);
    setEstimate(undefined);
    setSaveState({ status: 'editing' });
  }

  function changeAmount(index: number, value: string) {
    if (locked || pending.current) return;
    setGrams(current => current.map((amount, position) => position === index ? value : amount));
    setSaveState({ status: 'editing' });
  }

  async function analyze(input: string | File) {
    if (locked || pending.current) return;
    clear();
    pending.current = true;
    setBusy(true);
    try {
      const result = await analyzeMeal(authorization, input);
      setGrams(result.items.map(item => item.grams?.toString() ?? ''));
      setEstimate(result);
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
    }
  }

  async function save() {
    if (!authorization || !estimate || pending.current) return;
    if (saveState.status !== 'editing' && saveState.status !== 'retry') return;
    const id = saveState.status === 'retry' ? saveState.id : crypto.randomUUID();
    pending.current = true;
    setSaveState({ status: 'saving', id });
    try {
      await saveMeal(authorization, id, { items: reviewedItems(estimate, grams) });
      setSaveState({ status: 'saved' });
      void refresh();
    } catch (problem) {
      const error = problem instanceof MealError ? problem.message : labels.saveFailed;
      if (problem instanceof MealError && problem.status === 401) signOut();
      if (problem instanceof MealError && [400, 422].includes(problem.status)) {
        setSaveState({ status: 'editing', error });
      } else {
        setSaveState({ status: 'retry', id, error });
      }
    } finally {
      pending.current = false;
    }
  }

  return { estimate, grams, busy, error, saveState, locked, analyze, changeAmount, save, clear };
}
