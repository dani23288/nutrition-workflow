import { caloriesLabel, gramsLabel, nutritionLabel } from '../../nutrition.utils';
import type { DiaryEntryProps } from '../types/diary.types';
import { mealTime, mealTitle } from '../utils/diary.utils';

export function DiaryEntry({ meal }: DiaryEntryProps) {
  return (
    <details className="diary-entry">
      <summary>
        <span className="meal-name">
          <bdi>{mealTitle(meal.items)}</bdi>
          <time dateTime={meal.logged_at}>{mealTime(meal)}</time>
        </span>
        <span className="measurement">{caloriesLabel(meal.totals.kcal)}</span>
        <span className="entry-toggle" aria-hidden="true" />
      </summary>
      <div className="entry-detail">
        <ul aria-label="Ingredients">
          {meal.items.map((item, index) => (
            <li key={index}>
              <bdi>{item.name}</bdi>
              {typeof item.grams === 'number' && Number.isFinite(item.grams) && <span>{gramsLabel(item.grams)}</span>}
            </li>
          ))}
        </ul>
        <p className="measurement">{nutritionLabel(meal.totals)}</p>
      </div>
    </details>
  );
}
