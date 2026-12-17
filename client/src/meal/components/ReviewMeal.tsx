import { sumNutrients } from '../../../../shared/nutrition/nutrition.utils';
import { mealTitle } from '../../diary/utils/diary.utils';
import { caloriesLabel, gramsLabel } from '../../nutrition.utils';
import { IngredientReview } from './IngredientReview';
import { labels } from '../consts/meal.consts';
import type { ReviewProps } from '../types/meal.types';

export function ReviewMeal(props: ReviewProps) {
  const { review, save, editIngredient, reAnalyze, draft, back, saveState, locked, correction, canReanalyze, namesValid } = props;
  const saving = saveState.status === 'saving';
  const retrying = saveState.status === 'retry';
  const measured = review.items.flatMap(item => item.nutrition ?? []);
  const totals = review.totals ?? (measured.length ? sumNutrients(measured) : null);

  return (
    <section className="ingredients" aria-labelledby="review-heading">
      <button type="button" className="back" onClick={back}>← Back to meal</button>
      <p className="subtle">Review meal</p>
      <h1 id="review-heading" tabIndex={-1} dir="auto" data-screen-heading>{mealTitle(review.items)}</h1>
      <div className="nutrition" role="status" aria-label="Estimated nutrition">
        <div className="nutrition-top">
          <span>{review.totals ? 'Estimated nutrition' : 'Partial estimate'}</span>
          <strong>{totals ? caloriesLabel(totals.kcal) : '— kcal'}</strong>
        </div>
        <dl className="macros">
          <div><dt>Protein</dt><dd>{totals ? gramsLabel(totals.protein) : '— g'}</dd></div>
          <div><dt>Carbs</dt><dd>{totals ? gramsLabel(totals.carbs) : '— g'}</dd></div>
          <div><dt>Fat</dt><dd>{totals ? gramsLabel(totals.fat) : '— g'}</dd></div>
        </dl>
      </div>
      {!review.totals && <p className="subtle incomplete">{labels.incomplete}</p>}
      <form noValidate onSubmit={event => {
        event.preventDefault();
        void save();
      }}>
        <fieldset className="ingredient-list" disabled={locked} aria-label="Ingredients">
          {review.items.map((item, index) => (
            <IngredientReview key={index} index={index} draft={draft[index]} item={item}
              onChange={(field, value) => editIngredient(index, field, value)} />
          ))}
        </fieldset>
        {!namesValid && <p className="subtle">{labels.missingName}</p>}
        <div className="correction">
          <button type="button" disabled={!canReanalyze} onClick={() => void reAnalyze()}>Re-analyze</button>
          <small>Refresh estimates for names you change.</small>
          {correction?.status === 'pending' && <p role="status">{labels.correctionPending}</p>}
          {correction?.status === 'error' && <p role="alert">{correction.message}</p>}
        </div>
        <div className="review-actions">
          {'error' in saveState && saveState.error && <p role="alert">{saveState.error}</p>}
          {retrying && <p className="subtle">{labels.retryDetails}</p>}
          <button type="submit" className="primary" disabled={locked || (!retrying && (!review.totals || !namesValid))}>
            {saving ? 'Saving…' : retrying ? 'Retry save' : 'Save meal'}
          </button>
          {saving && <p role="status" className="sr-only">Saving meal…</p>}
        </div>
      </form>
    </section>
  );
}
