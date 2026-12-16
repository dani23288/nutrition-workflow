import type { Nutrients } from './nutrition.types';

export const zeroNutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0 } as const satisfies Nutrients;
export const referenceGrams = 100;
