import type { SavedMeal } from '../../../../shared/diary/diary.types';
import { dateFormat, fallbackTitle, timeFormat } from '../consts/diary.consts';

export function mealTitle(items: readonly { name: string }[]): string {
  const names = [...new Set(items.map(item => item.name.trim()).filter(Boolean))];
  return names.slice(0, 2).join(' & ') || fallbackTitle;
}

export function mealTime(meal: SavedMeal) {
  return new Date(meal.logged_at).toLocaleTimeString([], timeFormat);
}

export function diaryDate(date: Date) {
  return date.toLocaleDateString([], dateFormat);
}

export function withRecentSaves(meals: readonly SavedMeal[], latest: readonly SavedMeal[]): readonly SavedMeal[] {
  if (!latest.length) return meals;
  const byId = new Map(meals.map(meal => [meal.id, meal]));
  latest.forEach(meal => byId.set(meal.id, meal));
  byId.delete(latest[0].id);
  const others = [...byId.values()].sort((first, second) => Date.parse(second.logged_at) - Date.parse(first.logged_at));
  return [latest[0], ...others];
}
