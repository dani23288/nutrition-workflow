import type { z } from 'zod';
import type { descriptionSchema } from './meal.schema';

export type MealInput =
  | z.infer<typeof descriptionSchema>
  | { inlineData: { mimeType: string; data: string } };

export type UploadedPhoto = {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
};
