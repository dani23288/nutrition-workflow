export type ExtractionRequest = { body: unknown; file?: UploadedPhoto };

export type UploadedPhoto = {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
};
