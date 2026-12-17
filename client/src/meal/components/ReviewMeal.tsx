import type { ReactElement } from 'react';
import { IngredientReview } from './IngredientReview';
import { labels } from '../consts/meal.consts';
import type { ReviewProps } from '../types/meal.types';
import { saveStatus } from '../utils/meal.utils';

export function ReviewMeal(props: ReviewProps): ReactElement {
  const { review, signedIn, save, editIngredient, reAnalyze, draft, clear, saveState, locked, correction, canReanalyze, namesValid } = props;
  if (saveState.status === 'saved') return <p role="status">Meal saved to the diary.</p>;
  const saving = saveState.status === 'saving';
  const isUpdating = correction?.status === 'pending';
  return (
    <section className="ingredients" aria-labelledby="ingredients-heading">
      <h2 id="ingredients-heading">Review your estimate</h2>
      <p>AI-estimated nutrition. Re-analyze to refresh nutrition for names you change.</p>
      <form className="diary-controls" onSubmit={event => {
        event.preventDefault();
        void save();
      }}>
        <fieldset disabled={locked}>
          {review.items.map((item, index) => (
            <IngredientReview key={index} draft={draft[index]} item={item}
              onChange={(field, value) => editIngredient(index, field, value)} />
          ))}
        </fieldset>
        <p role="status">{saveStatus(saving, review.totals)}</p>
        {!namesValid && <p>{labels.missingName}</p>}
        <div className="actions">
          <button type="button" disabled={!canReanalyze} onClick={() => void reAnalyze()}>
            Re-analyze
          </button>
          {signedIn && <button type="submit" className="submit" disabled={!review.totals || !namesValid || saving || isUpdating}>
            {saveState.status === 'retry' ? 'Retry save' : 'Save'}
          </button>}
          <button type="button" disabled={locked} onClick={clear}>Close review</button>
        </div>
        {isUpdating && <p role="status">{labels.correctionPending}</p>}
        {correction?.status === 'error' && <p role="alert">{correction.message}</p>}
        {('error' in saveState && saveState.error) && <p role="alert">{saveState.error}</p>}
      </form>
    </section>
  );
}
