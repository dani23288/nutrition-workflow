import type { AnalysisQuota, Ingredient, MealEstimate } from '../../../shared/meal/meal.types';
import { nutritionItemSchema } from '../../../shared/nutrition/nutrition.schema';
import type { Nutrients } from '../../../shared/nutrition/nutrition.types';
import { nutritionLabel } from '../nutrition.utils';
import { inputLabels, labels } from './meal.consts';
import type { IngredientDraft, Mode } from './meal.types';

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

export function ingredientDrafts(estimate: MealEstimate): IngredientDraft[] {
  return estimate.items.map(original => ({
    original,
    analysis: original,
    name: original.name,
    grams: original.grams?.toString() ?? '',
  }));
}

export function validName({ name }: IngredientDraft) {
  return nutritionItemSchema.shape.name.safeParse(name).success;
}

export function changedNames(draft: readonly IngredientDraft[]) {
  const changes = new Map<number, string>();
  for (const [index, item] of draft.entries()) {
    const name = item.name.trim();
    if (name !== item.analysis.name) changes.set(index, name);
  }
  return changes;
}

export function applyCorrections(draft: readonly IngredientDraft[], changes: ReadonlyMap<number, string>, estimates: readonly Nutrients[]) {
  const corrected = new Map([...changes].map(([index, name], position) => [index, { name, nutritionPer100g: estimates[position] }]));
  return draft.map((item, index) => {
    const analysis = corrected.get(index);
    return analysis ? { ...item, analysis } : item;
  });
}

export function reviewedItems(draft: readonly IngredientDraft[]) {
  return draft.map(ingredient => {
    const amount = Number(ingredient.grams);
    return {
      name: ingredient.name.trim(),
      nutritionPer100g: ingredient.analysis.nutritionPer100g,
      grams: Number.isFinite(amount) && amount > 0 ? amount : null,
    };
  });
}

export function quotaLabel(quota: AnalysisQuota | null) {
  return quota ? `${quota.remaining} of ${quota.limit} analyses left today` : labels.quotaUnavailable;
}

export function readyMessage(count: number) {
  return 'Estimate ready. ' + count + (count === 1 ? ' ingredient' : ' ingredients') + ' found.';
}
