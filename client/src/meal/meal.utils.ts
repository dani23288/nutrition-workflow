import type { Ingredient, MealEstimate } from '../../../shared/meal/meal.types';
import type { Nutrients } from '../../../shared/nutrition/nutrition.types';
import { nutritionLabel } from '../nutrition.utils';
import { inputLabels, labels } from './meal.consts';
import type { Mode } from './meal.types';

export function amountLabel(grams: number | null, original: Ingredient) {
  if (grams === null) return labels.missing;
  if (grams !== original.grams) return labels.edited;
  if (original.amountSource === 'stated') return labels.stated;
  return labels.estimated;
}

export function saveStatus(saving: boolean, totals: Nutrients | null) {
  if (saving) return labels.saving;
  return totals ? nutritionLabel(totals) : labels.incomplete;
}

export function analysisLabel(mode: Mode, busy: boolean, retry = false) {
  const subject = inputLabels[mode];
  if (busy) return labels.analyzing + ' ' + subject + '…';
  return (retry ? labels.retry : labels.analyze) + ' ' + subject;
}

export function reviewedItems(estimate: MealEstimate, grams: readonly string[]) {
  return estimate.items.map(({ name, nutritionPer100g }, index) => {
    const amount = Number(grams[index]);
    return { name, nutritionPer100g, grams: Number.isFinite(amount) && amount > 0 ? amount : null };
  });
}

export function readyMessage(count: number) {
  return 'Estimate ready. ' + count + (count === 1 ? ' ingredient' : ' ingredients') + ' found.';
}
