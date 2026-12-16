import type { z } from 'zod';
import type { diaryEnvironment } from './diary.config';
import type { dayQuery } from './diary.schema';

export type DayQuery = z.infer<typeof dayQuery>;
export type DiaryEnvironment = z.infer<typeof diaryEnvironment>;

export type OwnerRequest = { mealOwner: string; headers: Record<string, string | undefined> };
