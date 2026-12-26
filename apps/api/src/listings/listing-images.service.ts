import { randomUUID } from "node:crypto";

import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import sharp from "sharp";

import type { ListingImageListResponse } from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import {
  S3ObjectStorageService,
  type S3StorageLocation,
  validateS3StorageLocation,
} from "@/infrastructure/storage/s3-object-storage.service.js";
import { PrismaListingImagesRepository } from "@/listings/repositories/prisma-listing-images.repository.js";

export const MAX_LISTING_IMAGE_BYTES = 5 * 1024 * 1024;
export interface ListingImageFile {
  buffer: Buffer;
  size: number;
  mimetype: string;
}
interface StoredListingImage {
  id: string;
  storageKey: string;
  sortOrder: number;
  isCover: boolean;
  width: number | null;
  height: number | null;
}

export async function computePerceptualHash(image: Buffer): Promise<string> {
  const { data, info } = await sharp(image)
    .greyscale()
    .resize(9, 8, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.channels !== 1 || data.length !== 72) {
    throw new Error("Unable to compute listing image perceptual hash");
  }

  let bits = "";
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      bits += data[y * 9 + x] > data[y * 9 + x + 1] ? "1" : "0";
    }
  }
  let hash = "";
  for (let index = 0; index < bits.length; index += 4) {
    hash += Number.parseInt(bits.slice(index, index + 4), 2).toString(16);
  }
  return hash;
}

@Injectable()
export class ListingImagesService {
  private readonly logger = new Logger(ListingImagesService.name);

  constructor(
    private readonly repository: PrismaListingImagesRepository,
    private readonly storage: S3ObjectStorageService,
    private readonly config: ConfigService,
  ) {}

  private location(): S3StorageLocation {
    if (this.config.get<string>("LISTING_IMAGES_ENABLED") !== "true") {
      throw new ServiceUnavailableException("Listing image storage is unavailable");
    }
    return validateS3StorageLocation({
      bucket: this.config.get<string>("OBJECT_STORAGE_BUCKET") ?? "",
      region: this.config.get<string>("OBJECT_STORAGE_REGION") ?? "",
      endpoint: this.config.get<string>("OBJECT_STORAGE_ENDPOINT") ?? "",
      accessKeyId: this.config.get<string>("OBJECT_STORAGE_ACCESS_KEY_ID") ?? "",
      secretAccessKey: this.config.get<string>("OBJECT_STORAGE_SECRET_ACCESS_KEY") ?? "",
    });
  }

  async upload(userId: string, listingId: string, file: ListingImageFile | undefined) {
    const location = this.location();
    if (
      !file ||
      !Buffer.isBuffer(file.buffer) ||
      file.size !== file.buffer.length ||
      file.size < 1 ||
      file.size > MAX_LISTING_IMAGE_BYTES
    ) {
      throw new BadRequestException("An image of at most 5 MiB is required");
    }
    const formats = new Map([
      ["image/jpeg", "jpeg"],
      ["image/png", "png"],
      ["image/webp", "webp"],
    ]);
    const expectedFormat = formats.get(file.mimetype);
    if (!expectedFormat) throw new BadRequestException("Only JPEG, PNG and WebP images are accepted");

    let output: { data: Buffer; info: { width: number; height: number } };
    try {
      const source = sharp(file.buffer, { limitInputPixels: 40_000_000, failOn: "error" });
      const metadata = await source.metadata();
      if (metadata.format !== expectedFormat || (metadata.pages ?? 1) !== 1) {
        throw new BadRequestException("The image format is invalid or animated");
      }
      output = await source
        .rotate()
        .resize(2048, 2048, { fit: "inside", withoutEnlargement: true })
        .flatten({ background: "#ffffff" })
        .jpeg({ quality: 85 })
        .toBuffer({ resolveWithObject: true });
    } catch (error: unknown) {
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException("The image could not be decoded");
    }

    const perceptualHash = await computePerceptualHash(output.data);
    const id = randomUUID();
    const key = `listing-images/${randomUUID()}.jpg`;
    await this.repository.add(
      userId,
      listingId,
      { id, key, width: output.info.width, height: output.info.height, perceptualHash },
      () => this.storage.put(location, key, output.data, "image/jpeg", "inline"),
      () => this.storage.remove(location, key),
    );
    return { id };
  }

  async draft(userId: string, listingId: string): Promise<ListingImageListResponse> {
    return this.toResponse(await this.repository.listDraft(userId, listingId));
  }

  async remove(userId: string, listingId: string, imageId: string): Promise<void> {
    const location = this.location();
    const key = await this.repository.remove(userId, listingId, imageId);
    if (!key.startsWith("listing-images/")) {
      this.logger.error(`Deleted image has an invalid storage reference; reconcile image ${imageId}`);
      throw new ServiceUnavailableException("Image deletion requires operator attention");
    }
    try {
      await this.storage.remove(location, key);
    } catch {
      this.logger.error(`Image deletion requires reconciliation for image ${imageId}`);
      throw new ServiceUnavailableException("Image deletion requires operator attention");
    }
  }

  async cover(userId: string, listingId: string, imageId: string): Promise<void> {
    await this.repository.cover(userId, listingId, imageId);
  }

  async public(slug: string): Promise<ListingImageListResponse> {
    return this.toResponse(await this.repository.listPublic(slug));
  }

  async review(principal: AuthPrincipal, listingId: string): Promise<ListingImageListResponse> {
    return this.toResponse(await this.repository.listReview(requireAdminPrincipal(principal), listingId));
  }

  async toResponse(rows: StoredListingImage[]): Promise<ListingImageListResponse> {
    const location = this.location();
    return {
      items: await Promise.all(
        rows.map(async (row) => {
          if (!row.storageKey.startsWith("listing-images/")) {
            throw new ServiceUnavailableException("Listing image storage reference is invalid");
          }
          return {
            id: row.id,
            sortOrder: row.sortOrder,
            isCover: row.isCover,
            width: row.width,
            height: row.height,
            url: await this.storage.signedReadUrl(location, row.storageKey, "image/jpeg", "inline"),
            expiresInSeconds: 60 as const,
          };
        }),
      ),
    };
  }
}
