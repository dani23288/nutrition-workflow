import { timeFormat } from './diary.consts';
import type { SavedMeal } from '../../../shared/diary/diary.types';

export function mealNames(meal: SavedMeal) {
  return meal.items.map(item => item.name).join(', ');
}

export function mealTime(meal: SavedMeal) {
  return new Date(meal.logged_at).toLocaleTimeString([], timeFormat);
}
