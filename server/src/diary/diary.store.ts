import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient } from './supabase.client';
import { diarySchema } from '../../../shared/diary/diary.schema';
import type { SavedMeal } from '../../../shared/diary/diary.types';
import type { CalculatedMeal } from '../../../shared/nutrition/nutrition.types';
import type { DiaryEnvironment } from './diary.types';
import { mealFields } from './diary.consts';
import { estimateUsageSchema, reservationSchema } from './diary.schema';

@Injectable()
export class DiaryStore {
  constructor(
    private readonly config: ConfigService<DiaryEnvironment, true>,
    private readonly supabase: SupabaseClient,
  ) {}

  get dailyLimit() {
    return this.config.get('MEAL_DAILY_LIMIT', { infer: true });
  }

  reserveEstimate(owner: string): Promise<boolean> {
    return this.supabase.request(reservationSchema, 'rpc/reserve_meal_estimate', {
      method: 'POST',
      body: JSON.stringify({
        meal_owner: owner,
        daily_limit: this.dailyLimit,
      }),
    });
  }

  async estimateUsage(owner: string, day: string) {
    const query = new URLSearchParams({ owner: 'eq.' + owner, utc_day: 'eq.' + day, select: 'requests' });
    const [usage] = await this.supabase.request(estimateUsageSchema, 'meal_estimate_usage?' + query);
    return usage?.requests ?? 0;
  }

  private async find(owner: string, id: string): Promise<SavedMeal | undefined> {
    const query = new URLSearchParams({ owner: 'eq.' + owner, id: 'eq.' + id, select: mealFields });
    const [meal] = await this.supabase.request(diarySchema, 'logged_meals?' + query);
    return meal;
  }

  async save(owner: string, id: string, items: CalculatedMeal['items'], totals: SavedMeal['totals']) {
    const query = new URLSearchParams({ on_conflict: 'owner,id', select: mealFields });
    const [created] = await this.supabase.request(diarySchema, 'logged_meals?' + query, {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify({ owner, id, items, totals }),
    });
    const meal = created ?? await this.find(owner, id);
    if (!meal) throw new ServiceUnavailableException('Could not confirm the save. Please retry.');
    return meal;
  }

  list(owner: string, start: string, end: string): Promise<SavedMeal[]> {
    const query = new URLSearchParams({
      owner: 'eq.' + owner, logged_at: 'gte.' + start, select: mealFields, order: 'logged_at.desc,id.desc',
    });
    query.append('logged_at', 'lt.' + end);
    return this.supabase.request(diarySchema, 'logged_meals?' + query);
  }
}
