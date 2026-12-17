import { maxNameLength } from '../../../../shared/meal/meal.consts';
import { nutritionLabel } from '../../nutrition.utils';
import { labels } from '../consts/meal.consts';
import { amountLabel } from '../utils/meal.utils';
import type { IngredientProps } from '../types/meal.types';

export function IngredientReview({ draft, item, onChange }: IngredientProps) {
  const { original, name, grams } = draft;
  return (
    <div className="review-item">
      <label>Food name <input type="text" name="food-name" dir="auto" maxLength={maxNameLength} value={name}
        onChange={event => onChange('name', event.target.value)} /></label>
      {original.originalText && <small dir="auto">{original.originalText}</small>}
      <label>Grams <input type="number" step="any" inputMode="decimal" value={grams}
        onChange={event => onChange('grams', event.target.value)} /></label>
      <small>{amountLabel(item.grams, original)}</small>
      {name.trim() === original.name && item.grams === original.grams && original.clarificationQuestion &&
        <small className="review">{original.clarificationQuestion}</small>}
      {item.nutrition && <small>{nutritionLabel(item.nutrition)}</small>}
      {!item.nutritionPer100g && <small className="review">{labels.missingNutrition}</small>}
    </div>
  );
}
