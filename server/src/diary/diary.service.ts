import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import type { ReviewedMeal } from '../../../shared/nutrition/nutrition.types';
import { calculateNutrition } from '../../../shared/nutrition/nutrition.utils';
import { DiaryStore } from './diary.store';
import type { DayQuery } from './diary.types';

@Injectable()
export class DiaryService {
  constructor(private readonly store: DiaryStore) {}

  list(owner: string, { start, end }: DayQuery) {
    return this.store.list(owner, start, end);
  }

  save(owner: string, id: string, meal: ReviewedMeal) {
    const { items, totals } = calculateNutrition(meal.items);
    if (!totals) throw new UnprocessableEntityException('Each food needs an amount and a nutrition estimate before saving.');
    return this.store.save(owner, id, items, totals);
  }
}
