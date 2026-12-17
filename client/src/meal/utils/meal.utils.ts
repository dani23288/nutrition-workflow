import type { AnalysisQuota } from '../../../../shared/diary/diary.types';
import type { Ingredient, MealEstimate } from '../../../../shared/meal/meal.types';
import { nutritionItemSchema } from '../../../../shared/nutrition/nutrition.schema';
import type { NutritionItemInput, Nutrients } from '../../../../shared/nutrition/nutrition.types';
import { nutritionLabel } from '../../nutrition.utils';
import { inputLabels, labels } from '../consts/meal.consts';
import type { IngredientDraft, IngredientNameChange, Mode } from '../types/meal.types';

export function amountLabel(grams: number | null, original: Ingredient): string {
  if (grams === null) return labels.missing;
  if (grams !== original.grams) return labels.edited;
  if (original.amountSource === 'stated') return labels.stated;
  return labels.estimated;
}

export function saveStatus(saving: boolean, totals: Nutrients | null): string {
  if (saving) return labels.saving;
  return totals ? nutritionLabel(totals) : labels.incomplete;
}

export function analysisLabel(mode: Mode, busy: boolean, retry = false): string {
  const subject = inputLabels[mode];
  if (busy) return labels.analyzing + ' ' + subject + '…';
  return (retry ? labels.retry : labels.analyze) + ' ' + subject;
}

export function toIngredientDrafts(estimate: MealEstimate): IngredientDraft[] {
  return estimate.items.map(original => ({
    original,
    analysis: { name: original.name, nutritionPer100g: original.nutritionPer100g },
    name: original.name,
    grams: original.grams?.toString() ?? '',
  }));
}

export function hasValidIngredientName({ name }: IngredientDraft): boolean {
  return nutritionItemSchema.shape.name.safeParse(name).success;
}

export function findIngredientNameChanges(draft: readonly IngredientDraft[]): IngredientNameChange[] {
  return draft.flatMap((item, index) => {
    const name = item.name.trim();
    return name === item.analysis.name ? [] : [{ index, name }];
  });
}

export function applyIngredientEstimates(
  draft: readonly IngredientDraft[],
  changes: readonly IngredientNameChange[],
  estimates: readonly Nutrients[],
): IngredientDraft[] {
  const updatedDraft = [...draft];
  changes.forEach(({ index, name }, responseIndex) => {
    updatedDraft[index] = {
      ...draft[index],
      analysis: { name, nutritionPer100g: estimates[responseIndex] },
    };
  });
  return updatedDraft;
}

export function reviewedItems(draft: readonly IngredientDraft[]): NutritionItemInput[] {
  return draft.map(ingredient => {
    const amount = Number(ingredient.grams);
    return {
      name: ingredient.name.trim(),
      nutritionPer100g: ingredient.analysis.nutritionPer100g,
      grams: Number.isFinite(amount) && amount > 0 ? amount : null,
    };
  });
}

export function quotaLabel(quota: AnalysisQuota | null): string {
  return quota ? `${quota.remaining} of ${quota.limit} analyses left today` : labels.quotaUnavailable;
}

export function readyMessage(count: number): string {
  return 'Estimate ready. ' + count + (count === 1 ? ' ingredient' : ' ingredients') + ' found.';
}
