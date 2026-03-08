import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { IStorageService, UploadResult } from '../../application/services/IStorageService';
import { logger } from '../http/middlewares/logger';

export interface S3Config {
  bucket: string;
  region: string;
  endpoint?: string;   // For MinIO in dev
  forcePathStyle?: boolean;
  publicBaseUrl?: string; // Override public URL base (MinIO)
}

export class S3StorageService implements IStorageService {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly publicBaseUrl?: string;

  constructor(config: S3Config) {
    this.bucket = config.bucket;
    this.publicBaseUrl = config.publicBaseUrl;

    this.client = new S3Client({
      region: config.region,
      ...(config.endpoint && { endpoint: config.endpoint }),
      ...(config.forcePathStyle && { forcePathStyle: true }),
    });
  }

  async upload(buffer: Buffer, key: string, mimeType: string): Promise<UploadResult> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
    });

    await this.client.send(command);

    const url = this.publicBaseUrl
      ? `${this.publicBaseUrl}/${this.bucket}/${key}`
      : `https://${this.bucket}.s3.amazonaws.com/${key}`;

    logger.info({ key, mimeType }, 'File uploaded to storage');
    return { url, key };
  }

  async delete(key: string): Promise<void> {
    const command = new DeleteObjectCommand({ Bucket: this.bucket, Key: key });
    await this.client.send(command);
    logger.info({ key }, 'File deleted from storage');
  }

  async getSignedUrl(key: string, expiresInSeconds = 3600): Promise<string> {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    return getSignedUrl(this.client, command, { expiresIn: expiresInSeconds });
  }
}

export function createStorageService(): S3StorageService {
  const isMinIO = process.env.STORAGE_DRIVER === 'minio';

  return new S3StorageService({
    bucket: process.env.AWS_BUCKET_NAME ?? 'pawpath-media',
    region: process.env.AWS_REGION ?? 'us-east-1',
    ...(isMinIO && {
      endpoint: process.env.MINIO_ENDPOINT ?? 'http://localhost:9000',
      forcePathStyle: true,
      publicBaseUrl: process.env.MINIO_PUBLIC_URL ?? 'http://localhost:9000',
    }),
  });
}
