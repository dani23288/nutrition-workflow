import { maxDescriptionLength, maxItems } from './meal.consts';
import { z } from 'zod';
import { nutritionItemSchema, nutrientsSchema } from '../nutrition/nutrition.schema';

export const descriptionSchema = z.strictObject({
  text: z.string().trim().min(1).max(maxDescriptionLength),
});

// Multer puts the photo in a separate field. Its accompanying form body must be empty.
export const photoBodySchema = z.strictObject({});

export const ingredientSchema = z.strictObject({
  ...nutritionItemSchema.shape,
  originalText: z.string().trim().min(1).max(maxDescriptionLength).nullable(),
  amountSource: z.enum(['stated', 'estimated', 'unknown']),
  confidence: z.enum(['high', 'medium', 'low']),
});

export const mealSchema = z.strictObject({ items: z.array(ingredientSchema).max(maxItems) });

export const correctionRequestSchema = z.strictObject({
  names: z.array(nutritionItemSchema.shape.name).min(1).max(maxItems),
});

export const correctionResponseSchema = z.strictObject({
  nutritionPer100g: z.array(nutrientsSchema).min(1).max(maxItems),
});

export const analysisQuotaSchema = z.strictObject({
  remaining: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
});

export const estimateSchema = z.strictObject({
  items: z.array(ingredientSchema.extend({
    needsClarification: z.boolean(),
    clarificationQuestion: z.string().nullable(),
    nutrition: nutrientsSchema.nullable(),
  })).min(1).max(maxItems),
  totals: nutrientsSchema.nullable(),
});
