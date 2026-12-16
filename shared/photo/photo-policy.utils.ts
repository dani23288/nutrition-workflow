import { maxPhotoBytes, photoTypeError, photoTypes } from './photo.consts';

export function photoError(name: string, type: string, size: number): string | undefined {
  const extension = name.slice(name.lastIndexOf('.')).toLowerCase();
  const expected = photoTypes.get(extension);
  // Browsers may omit the MIME type for phone photos. The API always checks the bytes.
  const hasType = type && type !== 'application/octet-stream';
  if (!expected || (hasType && type !== expected)) return photoTypeError;
  if (size === 0) return 'This file is empty. Choose another photo.';
  if (size > maxPhotoBytes) return 'Choose a photo up to 8 MB.';
}
