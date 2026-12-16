import type { z } from 'zod';
import type { savedMealSchema } from './diary.schema';

export type SavedMeal = z.infer<typeof savedMealSchema>;
