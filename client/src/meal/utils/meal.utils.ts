import type { AnalysisQuota } from '../../../../shared/diary/diary.types';
import type { MealEstimate } from '../../../../shared/meal/meal.types';
import { nutritionItemSchema } from '../../../../shared/nutrition/nutrition.schema';
import type { NutritionItemInput, Nutrients } from '../../../../shared/nutrition/nutrition.types';
import { labels } from '../consts/meal.consts';
import type { IngredientDraft, IngredientNameChange } from '../types/meal.types';

function needsInitialClarification(item: MealEstimate['items'][number]): boolean {
  return item.needsClarification || item.grams === null || item.nutritionPer100g === null;
}

export function toIngredientDrafts(estimate: MealEstimate): IngredientDraft[] {
  return [...estimate.items]
    .sort((first, second) => Number(needsInitialClarification(second)) - Number(needsInitialClarification(first)))
    .map(original => ({
      original,
      analysis: { name: original.name, nutritionPer100g: original.nutritionPer100g },
      name: original.name,
      grams: original.grams?.toString() ?? '',
    }));
}

export function clarificationFor(draft: IngredientDraft, grams: number | null): string | undefined {
  const { original, name, analysis } = draft;
  if (grams === null) return original.grams === null && original.clarificationQuestion
    ? original.clarificationQuestion
    : labels.missing;
  if (!analysis.nutritionPer100g) return labels.missingNutrition;
  if (original.needsClarification && name.trim() === original.name && grams === original.grams
    && analysis.nutritionPer100g === original.nutritionPer100g) {
    return original.clarificationQuestion ?? labels.clarify;
  }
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
