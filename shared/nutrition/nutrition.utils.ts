import { referenceGrams, zeroNutrients } from './nutrition.consts';
import type { CalculatedMeal, Nutrients, NutritionItemInput } from './nutrition.types';

function scale(values: Nutrients, factor: number): Nutrients {
  return {
    kcal: values.kcal * factor,
    protein: values.protein * factor,
    carbs: values.carbs * factor,
    fat: values.fat * factor,
  };
}

export function calculateNutrition<Item extends NutritionItemInput>(items: readonly Item[]): CalculatedMeal<Item> {
  const calculated = items.map(item => {
    const portion = item.grams === null || item.nutritionPer100g === null
      ? null
      : scale(item.nutritionPer100g, item.grams / referenceGrams);
    const nutrition = portion && Object.values(portion).every(Number.isFinite) ? portion : null;
    return { ...item, nutrition };
  });

  const portions = calculated.flatMap(item => item.nutrition ?? []);
  return { items: calculated, totals: portions.length === items.length ? sumNutrients(portions) : null };
}

export function sumNutrients(values: readonly Nutrients[]): Nutrients | null {
  const totals = values.reduce<Nutrients>((sum, value) => ({
    kcal: sum.kcal + value.kcal,
    protein: sum.protein + value.protein,
    carbs: sum.carbs + value.carbs,
    fat: sum.fat + value.fat,
  }), zeroNutrients);
  return Object.values(totals).every(Number.isFinite) ? totals : null;
}
