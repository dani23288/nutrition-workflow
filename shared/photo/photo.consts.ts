// Shared by the browser picker and the API. Keep this module free of server imports.
export const photoTypes: ReadonlyMap<string, string> = new Map([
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
