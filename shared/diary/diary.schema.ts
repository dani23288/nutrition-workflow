import { z } from 'zod';
import { nutrientsSchema } from '../nutrition/nutrition.schema';

export const savedMealSchema = z.object({
  id: z.uuid(),
  logged_at: z.iso.datetime({ offset: true }),
  items: z.array(z.object({ name: z.string() }).passthrough()),
  totals: nutrientsSchema,
});
export const diarySchema = z.array(savedMealSchema);

export const analysisQuotaSchema = z.strictObject({
  remaining: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
});
