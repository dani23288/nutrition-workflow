import { calculateNutrition } from '../../../shared/nutrition/nutrition.utils';
import { IngredientReview } from './IngredientReview';
import { reviewedItems, saveStatus } from './meal.utils';
import type { ReviewProps } from './meal.types';

export function ReviewMeal({ estimate, signedIn, save, changeAmount, grams, clear, saveState, locked }: ReviewProps) {
  if (saveState.status === 'saved') return <p role="status">Meal saved to the diary.</p>;
  const saving = saveState.status === 'saving';
  const result = calculateNutrition(reviewedItems(estimate, grams));
  return (
    <section className="ingredients" aria-labelledby="ingredients-heading">
      <h2 id="ingredients-heading">Review your estimate</h2>
      <p>AI-estimated nutrition. Adjust portions below or update your meal input above to correct a food.</p>
      <form className="diary-controls" onSubmit={event => {
        event.preventDefault();
        if (result.totals) void save();
      }}>
        <fieldset disabled={locked}>
          {result.items.map((item, index) => (
            <IngredientReview key={index} original={estimate.items[index]} item={item}
              grams={grams[index]} onChange={value => changeAmount(index, value)} />
          ))}
        </fieldset>
        <p role="status">{saveStatus(saving, result.totals)}</p>
        <div className="actions">
          {signedIn && <button type="submit" className="submit" disabled={!result.totals || saving}>
            {saveState.status === 'retry' ? 'Retry save' : 'Confirm and save'}
          </button>}
          <button type="button" disabled={locked} onClick={clear}>Close review</button>
        </div>
        {('error' in saveState && saveState.error) && <p role="alert">{saveState.error}</p>}
      </form>
    </section>
  );
}
