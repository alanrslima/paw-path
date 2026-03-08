export interface UploadResult {
  url: string;
  key: string;
}

export interface IStorageService {
  upload(buffer: Buffer, filename: string, mimeType: string): Promise<UploadResult>;
  delete(key: string): Promise<void>;
  getSignedUrl(key: string, expiresInSeconds?: number): Promise<string>;
}
