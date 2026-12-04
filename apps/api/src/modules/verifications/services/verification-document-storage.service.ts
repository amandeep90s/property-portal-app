import {
  DeleteObjectCommand,
  GetPublicAccessBlockCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Injectable, ServiceUnavailableException, type OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class VerificationDocumentStorageService implements OnModuleDestroy {
  private client?: S3Client;
  private clientRegion?: string;

  constructor(private readonly config: ConfigService) {}

  onModuleDestroy(): void {
    this.client?.destroy();
  }

  assertConfigured(): void {
    this.settings();
  }

  async put(key: string, bytes: Buffer, mimeType: string): Promise<void> {
    const { client, bucket } = this.settings();
    await this.assertPrivate(client, bucket);
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: bytes,
        ContentType: mimeType,
        ContentDisposition: "attachment",
        CacheControl: "no-store",
        ServerSideEncryption: "AES256",
      }),
      { abortSignal: AbortSignal.timeout(10_000) },
    );
  }

  async remove(key: string): Promise<void> {
    const { client, bucket } = this.settings();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }), {
      abortSignal: AbortSignal.timeout(10_000),
    });
  }

  async createReviewUrl(key: string): Promise<string> {
    const { client, bucket } = this.settings();
    await this.assertPrivate(client, bucket);
    return getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
        ResponseContentDisposition: "attachment",
        ResponseContentType: "application/octet-stream",
        ResponseCacheControl: "no-store",
      }),
      { expiresIn: 60 },
    );
  }

  async assertAvailable(key: string, fileSize: number): Promise<void> {
    const { client, bucket } = this.settings();
    await this.assertPrivate(client, bucket);
    try {
      const object = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }), {
        abortSignal: AbortSignal.timeout(10_000),
      });
      if (object.ContentLength !== fileSize || object.ServerSideEncryption !== "AES256") {
        throw new ServiceUnavailableException("Verification document is unavailable or invalid");
      }
    } catch (error: unknown) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }
      throw new ServiceUnavailableException("Verification document is unavailable or invalid");
    }
  }

  private async assertPrivate(client: S3Client, bucket: string): Promise<void> {
    let block;
    try {
      const response = await client.send(new GetPublicAccessBlockCommand({ Bucket: bucket }), {
        abortSignal: AbortSignal.timeout(5_000),
      });
      block = response.PublicAccessBlockConfiguration;
    } catch {
      throw new ServiceUnavailableException("Cannot verify private document storage configuration");
    }
    if (
      !block?.BlockPublicAcls ||
      !block.IgnorePublicAcls ||
      !block.BlockPublicPolicy ||
      !block.RestrictPublicBuckets
    ) {
      throw new ServiceUnavailableException("Document storage must block public access");
    }
  }

  private settings(): { client: S3Client; bucket: string } {
    const bucket = this.config.get<string>("VERIFICATION_DOCUMENTS_BUCKET");
    const region = this.config.get<string>("VERIFICATION_DOCUMENTS_REGION");
    const nodeEnv = this.config.get<string>("NODE_ENV");
    if (
      this.config.get<string>("VERIFICATION_DOCUMENTS_ENABLED") !== "true" ||
      (nodeEnv !== "development" && nodeEnv !== "test") ||
      !bucket ||
      !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket) ||
      !region ||
      !/^[a-z0-9-]+$/.test(region)
    ) {
      throw new ServiceUnavailableException("Verification document storage is unavailable");
    }
    if (!this.client) {
      this.client = new S3Client({ region });
      this.clientRegion = region;
    } else if (this.clientRegion !== region) {
      throw new ServiceUnavailableException("Document storage region changed; restart the API");
    }
    return { client: this.client, bucket };
  }
}
