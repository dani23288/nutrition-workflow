import { z } from 'zod';

export const descriptionSchema = z.strictObject({
  text: z.string().trim().min(1).max(2000),
});

export type MealInput =
  | z.infer<typeof descriptionSchema>
  | { inlineData: { mimeType: string; data: string } };

// Multer puts the photo in a separate field. Its accompanying form body must be empty.
export const photoBodySchema = z.strictObject({});

export const ingredientSchema = z.strictObject({
  name: z.string().trim().min(1).max(160),
  originalText: z.string().trim().min(1).max(2000).nullable(),
  grams: z.number().positive().nullable(),
  amountSource: z.enum(['stated', 'estimated', 'unknown']),
  confidence: z.enum(['high', 'medium', 'low']),
});

export const mealSchema = z.strictObject({ items: z.array(ingredientSchema).max(40) });

// The API adds review details after validating the fields returned by Gemini.
export type Ingredient = z.infer<typeof ingredientSchema> & {
  needsClarification: boolean;
  clarificationQuestion: string | null;
};
export type Meal = { items: Ingredient[] };
