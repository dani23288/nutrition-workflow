import {
  BadRequestException, Body, Controller, HttpCode, Post, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ExtractionService } from './extraction.service';
import type { UploadedPhoto } from './extraction.types';
import { descriptionSchema, photoBodySchema } from './meal.schema';
import { maxPhotoBytes } from './photo-policy';
import { PhotoPipe } from './photo.pipe';

@Controller('api/meals')
export class MealsController {
  constructor(private readonly extraction: ExtractionService) {}

  @Post('extract')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('photo', {
    limits: { fileSize: maxPhotoBytes, files: 1, fields: 1, fieldSize: 8000 },
  }))
  extract(
    @Body() body: unknown,
    @UploadedFile(PhotoPipe) photo?: UploadedPhoto,
  ) {
    if (photo) {
      // Require one source per request so a caption cannot contradict the photo.
      if (!photoBodySchema.safeParse(body).success) {
        throw new BadRequestException('Send either a description or a photo.');
      }
      // Send the in-memory upload inline so the server never needs a photo file on disk.
      return this.extraction.extract({
        inlineData: { mimeType: photo.mimetype, data: photo.buffer.toString('base64') },
      });
    }

    const input = descriptionSchema.safeParse(body);
    if (!input.success) {
      throw new BadRequestException('Describe a meal in 1–2,000 characters or choose a photo.');
    }
    return this.extraction.extract(input.data);
  }
}
