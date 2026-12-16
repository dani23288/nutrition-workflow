import type { Nutrients } from '../../shared/nutrition/nutrition.types';
import { format } from './nutrition.consts';

export function nutritionLabel({ kcal, protein, carbs, fat }: Nutrients) {
  return `${format.format(kcal)} kcal · ${format.format(protein)} g protein · ${format.format(carbs)} g carbs · ${format.format(fat)} g fat`;
}
