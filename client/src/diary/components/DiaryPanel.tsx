import { sumNutrients } from '../../../../shared/nutrition/nutrition.utils';
import { caloriesLabel } from '../../nutrition.utils';
import { DiaryEntry } from './DiaryEntry';
import type { DiaryPanelProps } from '../types/diary.types';
import { diaryDate } from '../utils/diary.utils';

export function DiaryPanel({ state, date, refresh, preview, confirmation }: DiaryPanelProps) {
  const meals = 'meals' in state ? state.meals : [];
  const totals = state.status === 'signedIn' || meals.length ? sumNutrients(meals.map(meal => meal.totals)) : null;
  return (
    <section className={preview ? 'diary diary-preview' : 'diary'} aria-labelledby="today-heading">
      <div className="diary-title">
        <div>
          {preview ? <h2 id="today-heading">Today</h2> : <h1 id="today-heading" tabIndex={-1} data-screen-heading>Today</h1>}
          <p className="subtle">{diaryDate(date)}</p>
        </div>
        {totals && <div className="daily-total"><strong>{caloriesLabel(totals.kcal)}</strong><small>Estimated total</small></div>}
      </div>
      {confirmation && <p className="subtle save-feedback" role="status">{confirmation}</p>}
      {state.status === 'loading' && <p role="status">Loading meals…</p>}
      {state.status === 'error' && (
        <div className="diary-error">
          <p role="alert">{state.error}</p>
          <button type="button" onClick={refresh}>Retry loading meals</button>
        </div>
      )}
      {state.status === 'signedIn' && !meals.length && <p className="subtle">No meals logged today.</p>}
      {meals.map(meal => <DiaryEntry key={meal.id} meal={meal} />)}
    </section>
  );
}
