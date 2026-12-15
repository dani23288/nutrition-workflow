import {
  BadRequestException, Body, Controller, FileTypeValidator, HttpCode,
  ParseFilePipe, Post, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import { ExtractionService } from './extraction.service';

const description = z.strictObject({ text: z.string().trim().min(1).max(2000) });

// Text requests skip this pipe's file checks. For uploads, detect the image type
// from its bytes so the MIME type sent to Gemini matches the actual file.
const photoPipe = new ParseFilePipe({
  fileIsRequired: false,
  validators: [new FileTypeValidator({
    fileType: /^image\/(jpeg|png|webp|heic|heif)$/,
    overrideMimeType: true,
    errorMessage: 'Choose a JPEG, PNG, WebP, HEIC or HEIF photo.',
  })],
});

@Controller('api/meals')
export class MealsController {
  constructor(private readonly extraction: ExtractionService) {}

  @Post('extract')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('photo', {
    limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 1, fieldSize: 8000 },
  }))
  extract(
    @Body() body: unknown,
    @UploadedFile(photoPipe) photo?: { buffer: Buffer; mimetype: string },
  ) {
    if (photo) {
      // Require one source per request so a caption cannot contradict the photo.
      if (!z.strictObject({}).safeParse(body).success) {
        throw new BadRequestException('Send either a description or a photo.');
      }
      // Send the in-memory upload inline so the server never needs a photo file on disk.
      return this.extraction.extract({
        inlineData: { mimeType: photo.mimetype, data: photo.buffer.toString('base64') },
      });
    }

    const input = description.safeParse(body);
    if (!input.success) {
      throw new BadRequestException('Describe a meal in 1–2,000 characters or choose a photo.');
    }
    return this.extraction.extract(input.data);
  }
}
