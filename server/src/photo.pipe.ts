import { BadRequestException, FileTypeValidator, PipeTransform } from '@nestjs/common';
import type { UploadedPhoto } from './extraction.types';
import { photoError, photoTypeError } from './photo-policy';

export class PhotoPipe implements PipeTransform {
  private readonly image = new FileTypeValidator({
    fileType: /^image\//,
    overrideMimeType: true,
  });

  async transform(photo?: UploadedPhoto) {
    if (!photo) return;
    const { originalname, mimetype, size } = photo;
    const error = photoError(originalname, mimetype, size);
    if (error) throw new BadRequestException(error);

    // Nest replaces mimetype with the detected format. Check the filename
    // against that format too, even when the browser supplied a matching type.
    const isImage = await this.image.isValid(photo);
    if (!isImage || photoError(originalname, photo.mimetype, size)) {
      throw new BadRequestException(photoTypeError);
    }
    return photo;
  }
}
