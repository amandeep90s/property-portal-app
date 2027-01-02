import { randomUUID } from "node:crypto";

import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import sharp from "sharp";

import type { ListingImageListResponse } from "@repo/contracts";
import type { ListingMediaCleanupMode } from "@repo/db";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { PublicMediaService } from "@/infrastructure/storage/public-media.service.js";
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
type ListingImageStorageReference = Pick<StoredListingImage, "id" | "storageKey">;
const IMAGE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    private readonly publicMedia: PublicMediaService,
  ) {}

  private location(): S3StorageLocation {
    if (this.config.get<string>("LISTING_IMAGES_ENABLED") !== "true") {
      throw new ServiceUnavailableException("Listing image storage is unavailable");
    }
    const bucket = this.config.get<string>("PRIVATE_LISTING_UPLOADS_BUCKET")?.trim() ?? "";
    if (
      bucket &&
      [this.config.get<string>("PUBLIC_MEDIA_BUCKET"), this.config.get<string>("PRIVATE_EVIDENCE_BUCKET")]
        .map((value) => value?.trim())
        .includes(bucket)
    ) {
      throw new ServiceUnavailableException("Listing image storage is unavailable");
    }
    return validateS3StorageLocation({
      bucket,
      region: this.config.get<string>("R2_REGION") ?? "",
      endpoint: this.config.get<string>("R2_ENDPOINT") ?? "",
      accessKeyId: this.config.get<string>("PRIVATE_LISTING_UPLOADS_ACCESS_KEY_ID") ?? "",
      secretAccessKey: this.config.get<string>("PRIVATE_LISTING_UPLOADS_SECRET_ACCESS_KEY") ?? "",
    });
  }

  private publicKey(storageKey: string): string {
    const match = /^listing-images\/([0-9a-f-]{36})\.jpg$/i.exec(storageKey);
    if (!match) throw new ServiceUnavailableException("Listing image storage reference is invalid");
    return `published-listing-images/${match[1]}.jpg`;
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
    const key = `listing-images/${id}.jpg`;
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

  async sellerCovers(userId: string, listingIds: string[]) {
    const rows = await this.repository.listSellerCovers(userId, listingIds);
    const result = new Map<string, { url: string; expiresInSeconds: number | null }>();
    const privateRows = rows.filter((row) => row.listing.status !== "PUBLISHED");
    const publicRows = rows.filter((row) => row.listing.status === "PUBLISHED");
    for (const row of publicRows) {
      result.set(row.listingId, { url: this.publicMedia.url(this.publicKey(row.storageKey)), expiresInSeconds: null });
    }
    if (privateRows.length > 0 && this.config.get<string>("LISTING_IMAGES_ENABLED") === "true") {
      try {
        const location = this.location();
        const signed = await Promise.all(
          privateRows.map(
            async (row) =>
              [
                row.listingId,
                {
                  url: await this.storage.signedReadUrl(location, row.storageKey, "image/jpeg", "inline", 900),
                  expiresInSeconds: 900,
                },
              ] as const,
          ),
        );
        for (const [listingId, image] of signed) result.set(listingId, image);
      } catch {
        this.logger.warn("Seller property cover photos are unavailable; continuing without thumbnails");
      }
    }
    return result;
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
    if (this.config.get<string>("LISTING_IMAGES_ENABLED") !== "true") {
      throw new ServiceUnavailableException("Listing image storage is unavailable");
    }
    const rows = await this.repository.listPublic(slug);
    return {
      items: rows.map((row) => {
        const key = this.publicKey(row.storageKey);
        return {
          id: row.id,
          sortOrder: row.sortOrder,
          isCover: row.isCover,
          width: row.width,
          height: row.height,
          url: this.publicMedia.url(key),
          expiresInSeconds: null,
        };
      }),
    };
  }

  publicCoverUrl(storageKey: string | null): string | null {
    return storageKey ? this.publicMedia.url(this.publicKey(storageKey)) : null;
  }

  async promoteListingImages(listingId: string): Promise<void> {
    const source = this.location();
    const images = await this.repository.listForPublicMedia(listingId);
    const results = await Promise.allSettled(
      images.map((image) =>
        this.publicMedia.copyFrom(source, image.storageKey, this.publicKey(image.storageKey), "image/jpeg"),
      ),
    );
    const failure = results.find((result): result is PromiseRejectedResult => result.status === "rejected");
    if (failure) {
      try {
        await this.runCleanupWithReconciliation(listingId, images, "REMOVE_PUBLIC");
      } catch {
        this.logger.error(`Partial public listing-image promotion requires reconciliation for listing ${listingId}`);
      }
      throw failure.reason;
    }
  }

  private imageReferences(imageIds: string[]): ListingImageStorageReference[] {
    if (
      imageIds.length > 20 ||
      new Set(imageIds).size !== imageIds.length ||
      imageIds.some((id) => !IMAGE_ID_PATTERN.test(id))
    ) {
      throw new BadRequestException("Listing media cleanup request is invalid");
    }
    return imageIds.map((id) => ({ id, storageKey: `listing-images/${id}.jpg` }));
  }

  private async performCleanup(images: ListingImageStorageReference[], mode: ListingMediaCleanupMode): Promise<void> {
    if (images.length === 0) return;
    const publicKeys = images.map((image) => this.publicKey(image.storageKey));
    if (mode === "REMOVE_PUBLIC") {
      await this.publicMedia.removeMany(publicKeys);
      return;
    }

    const privateLocation = this.location();
    if (mode === "REMOVE_PRIVATE") {
      const removals = await Promise.allSettled(
        images.map((image) => this.storage.remove(privateLocation, image.storageKey)),
      );
      if (removals.some((result) => result.status === "rejected")) {
        throw new ServiceUnavailableException("Private listing image removal requires operator attention");
      }
      return;
    }

    if (mode === "REMOVE_ALL") {
      const removals = await Promise.allSettled([
        this.publicMedia.removeMany(publicKeys),
        ...images.map((image) => this.storage.remove(privateLocation, image.storageKey)),
      ]);
      if (removals.some((result) => result.status === "rejected")) {
        throw new ServiceUnavailableException("Listing image removal requires operator attention");
      }
      return;
    }

    const copies = await Promise.allSettled(
      images.map(async (image) => {
        if (!(await this.storage.exists(privateLocation, image.storageKey))) {
          await this.publicMedia.copyToPrivate(
            this.publicKey(image.storageKey),
            privateLocation,
            image.storageKey,
            "image/jpeg",
          );
        }
      }),
    );
    if (copies.some((result) => result.status === "rejected")) {
      throw new ServiceUnavailableException("Private listing image restoration requires operator attention");
    }
    await this.publicMedia.removeMany(publicKeys);
  }

  private async runCleanupWithReconciliation(
    listingId: string,
    images: ListingImageStorageReference[],
    mode: ListingMediaCleanupMode,
  ): Promise<void> {
    try {
      await this.performCleanup(images, mode);
    } catch (error: unknown) {
      try {
        await this.repository.scheduleMediaCleanup(
          listingId,
          images.map((image) => image.id),
          mode,
        );
      } catch {
        this.logger.error(`Listing media cleanup could not be queued for listing ${listingId}`);
      }
      throw error;
    }
  }

  async processCleanupRequest(listingId: string, imageIds: string[], mode: ListingMediaCleanupMode): Promise<void> {
    try {
      if (!(await this.repository.shouldProcessMediaCleanup(listingId, mode))) return;
      await this.performCleanup(this.imageReferences(imageIds), mode);
    } catch (error: unknown) {
      this.logger.error(`Worker media cleanup failed for listing ${listingId}`);
      throw error;
    }
  }

  async removePrivateListingImages(listingId: string): Promise<void> {
    const images = await this.repository.listForPublicMedia(listingId);
    for (const image of images) this.publicKey(image.storageKey);
    await this.runCleanupWithReconciliation(listingId, images, "REMOVE_PRIVATE");
  }

  async resetForReupload(userId: string, listingId: string): Promise<void> {
    const images = await this.repository.clearForReupload(userId, listingId);
    await this.runCleanupWithReconciliation(listingId, images, "REMOVE_ALL");
  }

  async restoreListingImages(listingId: string): Promise<void> {
    const images = await this.repository.listForPublicMedia(listingId);
    await this.runCleanupWithReconciliation(listingId, images, "RESTORE_PRIVATE");
  }

  async withdrawListingImages(listingId: string): Promise<void> {
    const images = await this.repository.listForPublicMedia(listingId);
    await this.runCleanupWithReconciliation(listingId, images, "REMOVE_ALL");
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
