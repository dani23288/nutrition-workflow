import { useState } from 'react';
import type { Diary } from '../../diary/types/diary.types';
import { useMealAnalysis } from '../../meal/hooks/useMealAnalysis';
import { useMealInput } from '../../meal/hooks/useMealInput';
import type { JournalView } from '../types/journal.types';

export function useJournal(diary: Diary) {
  const [view, setView] = useState<JournalView>('log');
  const [confirmation, setConfirmation] = useState('');
  const composer = useMealInput();
  const workflow = useMealAnalysis(diary);

  function openLog() {
    setConfirmation('');
    setView('log');
  }

  function discard() {
    if (workflow.locked || workflow.busy) return;
    workflow.clear();
    composer.reset();
  }

  async function analyze(input: string | File) {
    if (await workflow.analyze(input)) setView(current => current === 'log' ? 'review' : current);
  }

  async function save() {
    const saved = await workflow.save();
    if (!saved) return;
    diary.recordSavedMeal(saved.meal);
    if (!saved.hasUnsavedEdits) discard();
    setConfirmation(saved.hasUnsavedEdits ? 'Meal saved. Your newer edits are still in your draft.' : 'Meal saved.');
    setView('diary');
  }

  return {
    view, confirmation, workflow, composer, analyze, save, discard, openLog,
    openDiary: () => setView('diary'),
    resume: () => setView('review'),
  };
}
