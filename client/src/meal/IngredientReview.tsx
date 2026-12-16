import { nutritionLabel } from '../nutrition.utils';
import { amountLabel } from './meal.utils';
import type { IngredientProps } from './meal.types';

export function IngredientReview({ original, item, grams, onChange }: IngredientProps) {
  return (
    <div className="review-item">
      <strong dir="auto">{item.name}</strong>
      {original.originalText && <small dir="auto">{original.originalText}</small>}
      <label>Grams <input type="number" step="any" inputMode="decimal" value={grams}
        onChange={event => onChange(event.target.value)} /></label>
      <small>{amountLabel(item.grams, original)}</small>
      {item.grams === original.grams && original.clarificationQuestion &&
        <small className="review">{original.clarificationQuestion}</small>}
      {item.nutrition && <small>{nutritionLabel(item.nutrition)}</small>}
      {!item.nutritionPer100g && <small>No nutrition estimate for this food. Try a more specific meal description.</small>}
    </div>
  );
}
