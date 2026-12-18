import { maxNameLength } from '../../../../shared/meal/meal.consts';
import { nutritionLabel } from '../../nutrition.utils';
import { labels } from '../consts/meal.consts';
import type { IngredientProps } from '../types/meal.types';
import { clarificationFor } from '../utils/meal.utils';

export function IngredientReview({ draft, item, index, onChange }: IngredientProps) {
  const clarification = clarificationFor(draft, item.grams);
  const hintId = `ingredient-${index}-hint`;
  return (
    <div className={clarification ? 'review-item attention' : 'review-item'}>
      <label>
        <span className="sr-only">Ingredient {index + 1} name</span>
        <input type="text" name="food-name" dir="auto" maxLength={maxNameLength} value={draft.name}
          aria-describedby={clarification && !item.nutritionPer100g ? hintId : undefined}
          onChange={event => onChange('name', event.target.value)} />
      </label>
      <label className="portion-field">
        <span aria-hidden="true">g</span>
        <span className="sr-only">Ingredient {index + 1} grams</span>
        <input type="number" step="any" inputMode="decimal" value={draft.grams}
          aria-describedby={clarification ? hintId : undefined}
          onChange={event => onChange('grams', event.target.value)} />
      </label>
      <p className="ingredient-nutrition measurement">
        {item.nutrition ? nutritionLabel(item.nutrition) : labels.ingredientNutritionUnavailable}
      </p>
      {clarification && <p className="ingredient-hint" id={hintId}><strong>Check ingredient.</strong> {clarification}</p>}
      {item.grams === null && !item.nutritionPer100g && <small className="ingredient-hint">{labels.missingNutrition}</small>}
    </div>
  );
}
