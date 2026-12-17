import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import type { AnalysisQuota, DiaryMeals, SavedMeal } from '../../../shared/diary/diary.types';
import type { ReviewedMeal } from '../../../shared/nutrition/nutrition.types';
import { calculateNutrition } from '../../../shared/nutrition/nutrition.utils';
import { DiaryStore } from './diary.store';
import type { DayQuery } from './diary.types';
import { utcDay } from './diary.utils';

@Injectable()
export class DiaryService {
  constructor(private readonly store: DiaryStore) {}

  list(owner: string, { start, end }: DayQuery): Promise<DiaryMeals> {
    return this.store.list(owner, start, end);
  }

  async getQuota(owner: string): Promise<AnalysisQuota> {
    const limit = this.store.dailyLimit;
    const used = await this.store.estimateUsage(owner, utcDay(new Date()));
    return { remaining: Math.max(0, limit - used), limit };
  }

  saveMeal(owner: string, id: string, meal: ReviewedMeal): Promise<SavedMeal> {
    const { items, totals } = calculateNutrition(meal.items);
    if (!totals) throw new UnprocessableEntityException('Each food needs an amount and a nutrition estimate before saving.');
    return this.store.save(owner, id, items, totals);
  }
}
