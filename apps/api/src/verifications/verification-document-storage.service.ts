import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  S3ObjectStorageService,
  type S3StorageLocation,
  validateS3StorageLocation,
} from "@/infrastructure/storage/s3-object-storage.service.js";

@Injectable()
export class VerificationDocumentStorageService {
  constructor(
    private readonly config: ConfigService,
    private readonly storage: S3ObjectStorageService,
  ) {}

  assertConfigured(): void {
    this.location();
  }

  async put(key: string, bytes: Buffer, mimeType: string): Promise<void> {
    await this.storage.put(this.location(), key, bytes, mimeType, "attachment");
  }

  async remove(key: string): Promise<void> {
    await this.storage.remove(this.location(), key);
  }

  async createReviewUrl(key: string): Promise<string> {
    return this.storage.signedReadUrl(this.location(), key, "application/octet-stream", "attachment");
  }

  async assertAvailable(key: string, fileSize: number): Promise<void> {
    const result = await this.storage.head(this.location(), key);
    if (result.contentLength !== fileSize) {
      throw new ServiceUnavailableException("Verification document is unavailable or invalid");
    }
  }

  private location(): S3StorageLocation {
    const nodeEnv = this.config.get<string>("NODE_ENV");
    if (
      this.config.get<string>("VERIFICATION_DOCUMENTS_ENABLED") !== "true" ||
      (nodeEnv !== "development" && nodeEnv !== "test")
    ) {
      throw new ServiceUnavailableException("Verification document storage is unavailable");
    }

    return validateS3StorageLocation({
      bucket:
        this.config.get<string>("VERIFICATION_DOCUMENTS_BUCKET") ||
        this.config.get<string>("LISTING_IMAGES_BUCKET") ||
        "",
      region:
        this.config.get<string>("VERIFICATION_DOCUMENTS_REGION") ||
        this.config.get<string>("LISTING_IMAGES_REGION") ||
        "",
      endpoint:
        this.config.get<string>("VERIFICATION_DOCUMENTS_ENDPOINT") ||
        this.config.get<string>("LISTING_IMAGES_ENDPOINT") ||
        "",
      accessKeyId:
        this.config.get<string>("VERIFICATION_DOCUMENTS_ACCESS_KEY_ID") ||
        this.config.get<string>("LISTING_IMAGES_ACCESS_KEY_ID") ||
        "",
      secretAccessKey:
        this.config.get<string>("VERIFICATION_DOCUMENTS_SECRET_ACCESS_KEY") ||
        this.config.get<string>("LISTING_IMAGES_SECRET_ACCESS_KEY") ||
        "",
    });
  }
}
