import { sumNutrients } from '../../../shared/nutrition/nutrition.utils';
import { nutritionLabel } from '../nutrition.utils';
import type { DiaryPanelProps } from './diary.types';
import { mealNames, mealTime } from './diary.utils';
import { SignInForm } from './SignInForm';

export function DiaryPanel({ state, signIn, signOut, refresh, saving, signedIn }: DiaryPanelProps) {
  if (state.status === 'disabled') return null;
  const meals = state.status === 'signedIn' ? state.meals : [];
  const totals = sumNutrients(meals.map(meal => meal.totals));
  return (
    <section className="diary" aria-label="Today's meals">
      <h2>Today’s meals</h2>
      {state.status === 'loading' && <p role="status">Loading meals…</p>}
      {state.status === 'signedOut' && <SignInForm signIn={signIn} />}
      {state.status === 'error' && <button type="button" onClick={refresh}>Retry loading meals</button>}
      {'error' in state && state.error && <p role="alert">{state.error}</p>}
      {signedIn && <button type="button" disabled={saving} onClick={() => signOut()}>Sign out</button>}
      {state.status === 'signedIn' && <>
        {meals.length ? <>
          <p>{totals && nutritionLabel(totals)}</p>
          <ul>{meals.map(meal => <li key={meal.id}>
            <span dir="auto">{mealNames(meal)}</span>
            <small>{mealTime(meal)}</small>
          </li>)}</ul>
        </> : <p>No meals logged today.</p>}
      </>}
    </section>
  );
}
