import { BadRequestException } from '@nestjs/common';
import type { PipeTransform } from '@nestjs/common';
import { descriptionSchema, photoBodySchema } from '../../../shared/meal/meal.schema';

import type { MealInput } from '../../../shared/meal/meal.types';
import type { ExtractionRequest } from './extraction.types';
import { PhotoPipe } from './photo.pipe';

export class InputPipe implements PipeTransform {
  private readonly photos = new PhotoPipe();

  async transform({ body, file }: ExtractionRequest): Promise<MealInput> {
    if (file) {
      if (!photoBodySchema.safeParse(body).success) {
        throw new BadRequestException('Send either a description or a photo.');
      }
      const photo = await this.photos.transform(file);
      return { inlineData: { mimeType: photo.mimetype, data: photo.buffer.toString('base64') } };
    }
    const input = descriptionSchema.safeParse(body);
    if (!input.success) throw new BadRequestException('Describe a meal in 1–2,000 characters or choose a photo.');
    return input.data;
  }
}
