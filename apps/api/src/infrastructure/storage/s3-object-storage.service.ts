import {
  DeleteObjectCommand,
  GetObjectCommand,
  GetPublicAccessBlockCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Injectable, OnModuleDestroy, ServiceUnavailableException } from "@nestjs/common";

export interface S3StorageLocation {
  bucket: string;
  region: string;
}

@Injectable()
export class S3ObjectStorageService implements OnModuleDestroy {
  private readonly clients = new Map<string, S3Client>();

  onModuleDestroy(): void {
    for (const client of this.clients.values()) client.destroy();
  }

  private settings({ bucket, region }: S3StorageLocation): { client: S3Client; bucket: string } {
    if (!bucket || !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket) || !region || !/^[a-z0-9-]+$/.test(region)) {
      throw new ServiceUnavailableException("Object storage is unavailable");
    }
    let client = this.clients.get(region);
    if (!client) {
      client = new S3Client({ region });
      this.clients.set(region, client);
    }
    return { client, bucket };
  }

  private async privateBucket(client: S3Client, bucket: string): Promise<void> {
    let response;
    try {
      response = await client.send(new GetPublicAccessBlockCommand({ Bucket: bucket }), {
        abortSignal: AbortSignal.timeout(5_000),
      });
    } catch {
      throw new ServiceUnavailableException("Cannot verify private storage configuration");
    }
    const block = response.PublicAccessBlockConfiguration;
    if (
      !block?.BlockPublicAcls ||
      !block.IgnorePublicAcls ||
      !block.BlockPublicPolicy ||
      !block.RestrictPublicBuckets
    ) {
      throw new ServiceUnavailableException("Object storage must block public access");
    }
  }

  async put(
    location: S3StorageLocation,
    key: string,
    bytes: Buffer,
    contentType: string,
    disposition: "attachment" | "inline" = "attachment",
  ): Promise<void> {
    const { client, bucket } = this.settings(location);
    await this.privateBucket(client, bucket);
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: bytes,
        ContentType: contentType,
        ContentDisposition: disposition,
        CacheControl: "private, no-store",
        ServerSideEncryption: "AES256",
      }),
      { abortSignal: AbortSignal.timeout(10_000) },
    );
  }

  async remove(location: S3StorageLocation, key: string): Promise<void> {
    const { client, bucket } = this.settings(location);
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }), {
      abortSignal: AbortSignal.timeout(10_000),
    });
  }

  async signedReadUrl(
    location: S3StorageLocation,
    key: string,
    contentType: string,
    disposition: "attachment" | "inline" = "attachment",
  ): Promise<string> {
    const { client, bucket } = this.settings(location);
    await this.privateBucket(client, bucket);
    return getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
        ResponseContentType: contentType,
        ResponseContentDisposition: disposition,
        ResponseCacheControl: "private, no-store",
      }),
      { expiresIn: 60 },
    );
  }
}
