import { z } from 'zod';
import { maxItems } from '../../../shared/meal/meal.consts';
import { nutrientsSchema, nutritionItemSchema } from '../../../shared/nutrition/nutrition.schema';

export const correctionReplySchema = z.strictObject({
  items: z.array(z.strictObject({
    index: z.number().int().nonnegative(),
    name: nutritionItemSchema.shape.name,
    nutritionPer100g: nutrientsSchema.nullable(),
  })).max(maxItems),
});
