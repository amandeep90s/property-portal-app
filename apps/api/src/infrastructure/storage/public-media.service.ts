import { Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import {
  S3ObjectStorageService,
  type S3StorageLocation,
  validateS3StorageLocation,
} from "@/infrastructure/storage/s3-object-storage.service.js";

const PUBLIC_MEDIA_CACHE_CONTROL = "public, max-age=31536000, immutable";

@Injectable()
export class PublicMediaService {
  private readonly logger = new Logger(PublicMediaService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly storage: S3ObjectStorageService,
  ) {}

  location(): S3StorageLocation {
    const bucket = this.config.get<string>("PUBLIC_MEDIA_BUCKET")?.trim() ?? "";
    const privateBuckets = [
      this.config.get<string>("PRIVATE_LISTING_UPLOADS_BUCKET"),
      this.config.get<string>("PRIVATE_EVIDENCE_BUCKET"),
    ]
      .map((value) => value?.trim())
      .filter((value): value is string => Boolean(value));
    if (privateBuckets.includes(bucket)) {
      throw new ServiceUnavailableException("Public media storage is unavailable");
    }
    return validateS3StorageLocation({
      bucket,
      region: this.config.get<string>("R2_REGION") ?? "",
      endpoint: this.config.get<string>("R2_ENDPOINT") ?? "",
      accessKeyId: this.config.get<string>("PUBLIC_MEDIA_ACCESS_KEY_ID") ?? "",
      secretAccessKey: this.config.get<string>("PUBLIC_MEDIA_SECRET_ACCESS_KEY") ?? "",
    });
  }

  url(key: string): string {
    const baseUrl = this.baseUrl();
    this.location();
    this.validateKey(key);
    return `${baseUrl}/${key.split("/").map(encodeURIComponent).join("/")}`;
  }

  async put(key: string, bytes: Buffer, contentType: string): Promise<string> {
    this.validateKey(key);
    const url = this.url(key);
    await this.storage.put(this.location(), key, bytes, contentType, "inline", PUBLIC_MEDIA_CACHE_CONTROL);
    return url;
  }

  async copyFrom(
    source: S3StorageLocation,
    sourceKey: string,
    destinationKey: string,
    contentType: string,
  ): Promise<string> {
    this.validateKey(destinationKey);
    const bytes = await this.storage.read(source, sourceKey);
    return this.put(destinationKey, bytes, contentType);
  }

  async copyToPrivate(
    sourceKey: string,
    destination: S3StorageLocation,
    destinationKey: string,
    contentType: string,
  ): Promise<void> {
    const match = /^published-listing-images\/([0-9a-f-]{36})\.jpg$/i.exec(sourceKey);
    if (!match || destinationKey !== `listing-images/${match[1]}.jpg`) {
      throw new ServiceUnavailableException("Public media reference is invalid");
    }
    const bytes = await this.storage.read(this.location(), sourceKey);
    await this.storage.put(destination, destinationKey, bytes, contentType, "inline");
  }

  async remove(key: string): Promise<void> {
    await this.removeMany([key]);
  }

  async removeMany(keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    for (const key of keys) this.validateKey(key);
    const location = this.location();
    const urls = keys.map((key) => this.url(key));
    const removals = await Promise.allSettled(keys.map((key) => this.storage.remove(location, key)));
    let purgeFailed = false;
    try {
      await this.purge(urls);
    } catch {
      purgeFailed = true;
    }
    if (purgeFailed || removals.some((result) => result.status === "rejected")) {
      throw new ServiceUnavailableException("Public media removal requires operator attention");
    }
  }

  private baseUrl(): string {
    const raw = this.config.get<string>("PUBLIC_MEDIA_BASE_URL")?.trim() ?? "";
    try {
      const parsed = new URL(raw);
      if (
        parsed.protocol !== "https:" ||
        !parsed.hostname ||
        parsed.username ||
        parsed.password ||
        parsed.search ||
        parsed.hash ||
        (parsed.pathname !== "" && parsed.pathname !== "/")
      ) {
        throw new Error("Invalid public media URL");
      }
      return parsed.origin;
    } catch {
      throw new ServiceUnavailableException("Public media is unavailable");
    }
  }

  private validateKey(key: string): void {
    if (!/^(?:profile-avatars\/[0-9a-f-]{36}|published-listing-images)\/[0-9a-f-]{36}\.jpg$/i.test(key)) {
      throw new ServiceUnavailableException("Public media reference is invalid");
    }
  }

  private async purge(urls: string[]): Promise<void> {
    const zoneId = this.config.get<string>("PUBLIC_MEDIA_CLOUDFLARE_ZONE_ID")?.trim() ?? "";
    const token = this.config.get<string>("PUBLIC_MEDIA_CLOUDFLARE_API_TOKEN")?.trim() ?? "";
    if (!/^[a-f0-9]{32}$/i.test(zoneId) || !token) {
      throw new ServiceUnavailableException("Public media cache purge is not configured");
    }

    let response: Response;
    try {
      response = await fetch(`https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ files: urls }),
        signal: AbortSignal.timeout(10_000),
      });
      const result: unknown = await response.json();
      if (
        !response.ok ||
        typeof result !== "object" ||
        result === null ||
        !("success" in result) ||
        result.success !== true
      ) {
        throw new Error("Cache purge failed");
      }
    } catch {
      this.logger.error("Public media cache purge failed; operator reconciliation is required");
      throw new ServiceUnavailableException("Public media cache purge failed");
    }
  }
}
