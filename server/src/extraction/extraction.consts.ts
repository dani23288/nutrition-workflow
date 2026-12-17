import { maxPhotoBytes } from '../../../shared/photo/photo.consts';

export const uploadLimits = { fileSize: maxPhotoBytes, files: 1, fields: 1, fieldSize: 8000 } as const;
export const correctionInputError = 'Provide the revised food names.';
export const dailyLimitError = 'Daily estimate limit reached. Try again tomorrow (UTC).';
