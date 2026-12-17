import { diaryDisabled } from '../../../shared/diary/diary.consts';
import type { ZodType } from 'zod';
import { diarySchema, savedMealSchema } from '../../../shared/diary/diary.schema';
import { analysisQuotaSchema, correctionResponseSchema, estimateSchema } from '../../../shared/meal/meal.schema';
import type { CorrectionRequest } from '../../../shared/meal/meal.types';
import type { ReviewedMeal } from '../../../shared/nutrition/nutrition.types';
import { mealsUrl, timeouts } from './meal-api.consts';
import { messageOf } from './meal-api.utils';

export class MealError extends Error {
  constructor(readonly status: number, message: string, readonly disabled = false) {
    super(message);
  }
}

async function request<T>(url: string, authorization: string, init: RequestInit, schema: ZodType<T>) {
  const headers = new Headers(init.headers);
  if (authorization) headers.set('Authorization', authorization);
  const response = await fetch(url, { ...init, headers });
  const data: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const disabled = response.status === 404 && !!data && typeof data === 'object'
      && 'code' in data && data.code === diaryDisabled;
    throw new MealError(response.status, messageOf(data, 'Meal request failed. Please retry.'), disabled);
  }
  return schema.parse(data);
}

export function loadDiary(authorization: string, day: URLSearchParams, abort: AbortSignal) {
  const signal = AbortSignal.any([abort, AbortSignal.timeout(timeouts.diary)]);
  return request(mealsUrl + '?' + day, authorization, { signal }, diarySchema);
}

export function analyzeMeal(authorization: string, input: string | File) {
  const body = new FormData();
  if (typeof input === 'string') body.append('text', input.trim());
  else body.append('photo', input);
  return request(mealsUrl + '/extract', authorization, {
    method: 'POST', body, signal: AbortSignal.timeout(timeouts.analyze),
  }, estimateSchema);
}

export function reanalyzeFoods(authorization: string, input: CorrectionRequest) {
  return request(mealsUrl + '/reanalyze', authorization, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input), signal: AbortSignal.timeout(timeouts.analyze),
  }, correctionResponseSchema);
}

export function loadAnalysisQuota(authorization: string, abort: AbortSignal) {
  const signal = AbortSignal.any([abort, AbortSignal.timeout(timeouts.diary)]);
  return request(mealsUrl + '/quota', authorization, { signal }, analysisQuotaSchema);
}

export function saveMeal(authorization: string, id: string, meal: ReviewedMeal) {
  return request(mealsUrl, authorization, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': id },
    body: JSON.stringify(meal),
    signal: AbortSignal.timeout(timeouts.save),
  }, savedMealSchema);
}

export async function healthAvailable() {
  const response = await fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(timeouts.health) });
  const data: unknown = await response.json();
  return response.ok && !!data && typeof data === 'object' && 'status' in data && data.status === 'ok';
}
