// Shared by the browser picker and the API. Keep this module free of server imports.
const photoTypes = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.heic', 'image/heic'],
  ['.heif', 'image/heif'],
]);

export const photoAccept = Array.from(photoTypes.keys()).join(', ');
export const maxPhotoBytes = 8 * 1024 * 1024;
export const photoTypeError = `Choose a photo whose format matches its extension (${photoAccept}).`;

export function photoError(name: string, type: string, size: number): string | undefined {
  const extension = name.slice(name.lastIndexOf('.')).toLowerCase();
  const expected = photoTypes.get(extension);
  // Browsers may omit the MIME type for phone photos. The API always checks the bytes.
  const hasType = type && type !== 'application/octet-stream';
  if (!expected || (hasType && type !== expected)) return photoTypeError;
  if (size === 0) return 'This file is empty. Choose another photo.';
  if (size > maxPhotoBytes) return 'Choose a photo up to 8 MB.';
}
