import type { Nutrients } from '../../shared/nutrition/nutrition.types';
import { format } from './nutrition.consts';

export function caloriesLabel(kcal: number) {
  return `${format.format(kcal)} kcal`;
}

export function gramsLabel(grams: number) {
  return `${format.format(grams)} g`;
}

export function nutritionLabel({ kcal, protein, carbs, fat }: Nutrients) {
  return `${caloriesLabel(kcal)} · ${gramsLabel(protein)} protein · ${gramsLabel(carbs)} carbs · ${gramsLabel(fat)} fat`;
}
