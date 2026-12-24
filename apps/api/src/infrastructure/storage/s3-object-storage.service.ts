import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Injectable, OnModuleDestroy, ServiceUnavailableException } from "@nestjs/common";

export interface S3StorageLocation {
  bucket: string;
  region: string;
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export function validateS3StorageLocation(location: S3StorageLocation): S3StorageLocation {
  const bucket = location.bucket.trim();
  const region = location.region.trim();
  const endpoint = location.endpoint.trim();
  const accessKeyId = location.accessKeyId.trim();
  const secretAccessKey = location.secretAccessKey.trim();
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket) || region !== "auto" || !accessKeyId || !secretAccessKey) {
    throw new ServiceUnavailableException("Object storage is unavailable");
  }

  let parsedEndpoint: URL;
  try {
    parsedEndpoint = new URL(endpoint);
  } catch {
    throw new ServiceUnavailableException("Object storage is unavailable");
  }
  if (
    parsedEndpoint.protocol !== "https:" ||
    !parsedEndpoint.hostname ||
    parsedEndpoint.username ||
    parsedEndpoint.password ||
    parsedEndpoint.search ||
    parsedEndpoint.hash ||
    (parsedEndpoint.pathname !== "" && parsedEndpoint.pathname !== "/")
  ) {
    throw new ServiceUnavailableException("Object storage is unavailable");
  }

  return {
    bucket,
    region,
    endpoint: parsedEndpoint.origin,
    accessKeyId,
    secretAccessKey,
  };
}

@Injectable()
export class S3ObjectStorageService implements OnModuleDestroy {
  private readonly clients = new Map<string, S3Client>();

  onModuleDestroy(): void {
    for (const client of this.clients.values()) client.destroy();
    this.clients.clear();
  }

  private settings(location: S3StorageLocation): { client: S3Client; bucket: string } {
    const settings = validateS3StorageLocation(location);
    const cacheKey = [settings.endpoint, settings.region, settings.accessKeyId, settings.secretAccessKey].join("|");
    let client = this.clients.get(cacheKey);
    if (!client) {
      client = new S3Client({
        region: settings.region,
        endpoint: settings.endpoint,
        credentials: {
          accessKeyId: settings.accessKeyId,
          secretAccessKey: settings.secretAccessKey,
        },
        requestChecksumCalculation: "WHEN_REQUIRED",
        responseChecksumValidation: "WHEN_REQUIRED",
      });
      this.clients.set(cacheKey, client);
    }
    return { client, bucket: settings.bucket };
  }

  async put(
    location: S3StorageLocation,
    key: string,
    bytes: Buffer,
    contentType: string,
    disposition: "attachment" | "inline" = "attachment",
  ): Promise<void> {
    const { client, bucket } = this.settings(location);
    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: bytes,
          ContentType: contentType,
          ContentDisposition: disposition,
          CacheControl: "private, no-store",
        }),
        { abortSignal: AbortSignal.timeout(10_000) },
      );
    } catch {
      throw new ServiceUnavailableException("Object storage is unavailable");
    }
  }

  async remove(location: S3StorageLocation, key: string): Promise<void> {
    const { client, bucket } = this.settings(location);
    try {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }), {
        abortSignal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new ServiceUnavailableException("Object storage is unavailable");
    }
  }

  async head(location: S3StorageLocation, key: string): Promise<{ contentLength: number | undefined }> {
    const { client, bucket } = this.settings(location);
    try {
      const result = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }), {
        abortSignal: AbortSignal.timeout(10_000),
      });
      return { contentLength: result.ContentLength };
    } catch {
      throw new ServiceUnavailableException("Object storage is unavailable");
    }
  }

  async signedReadUrl(
    location: S3StorageLocation,
    key: string,
    contentType: string,
    disposition: "attachment" | "inline" = "attachment",
  ): Promise<string> {
    const { client, bucket } = this.settings(location);
    try {
      return await getSignedUrl(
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
    } catch {
      throw new ServiceUnavailableException("Object storage is unavailable");
    }
  }
}
