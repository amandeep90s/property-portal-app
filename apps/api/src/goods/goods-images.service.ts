import { randomUUID } from "node:crypto";

import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import sharp from "sharp";

import type { GoodsImageListResponse } from "@repo/contracts";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";
import {
  S3ObjectStorageService,
  type S3StorageLocation,
  validateS3StorageLocation,
} from "@/infrastructure/storage/s3-object-storage.service.js";

export const MAX_GOODS_IMAGE_BYTES = 5 * 1024 * 1024;
export interface GoodsImageFile {
  buffer: Buffer;
  size: number;
  mimetype: string;
}

@Injectable()
export class GoodsImagesService {
  private readonly logger = new Logger(GoodsImagesService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: S3ObjectStorageService,
    private readonly config: ConfigService,
  ) {}

  private location(): S3StorageLocation {
    if (this.config.get<string>("LISTING_IMAGES_ENABLED") !== "true") {
      throw new ServiceUnavailableException("Goods image storage is unavailable");
    }
    const bucket = (this.config.get<string>("PRIVATE_LISTING_UPLOADS_BUCKET") ?? "").trim();
    if (
      [this.config.get<string>("PRIVATE_EVIDENCE_BUCKET"), this.config.get<string>("PUBLIC_MEDIA_BUCKET")].some(
        (value) => value?.trim() === bucket && bucket !== "",
      )
    ) {
      throw new ServiceUnavailableException("Goods image storage is unavailable");
    }
    return validateS3StorageLocation({
      bucket,
      region: this.config.get<string>("R2_REGION") ?? "",
      endpoint: this.config.get<string>("R2_ENDPOINT") ?? "",
      accessKeyId: this.config.get<string>("PRIVATE_LISTING_UPLOADS_ACCESS_KEY_ID") ?? "",
      secretAccessKey: this.config.get<string>("PRIVATE_LISTING_UPLOADS_SECRET_ACCESS_KEY") ?? "",
    });
  }

  async upload(userId: string, goodsId: string, file: GoodsImageFile | undefined) {
    const location = this.location();
    if (
      !file ||
      !Buffer.isBuffer(file.buffer) ||
      file.size !== file.buffer.length ||
      file.size < 1 ||
      file.size > MAX_GOODS_IMAGE_BYTES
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
      if (metadata.format !== expectedFormat || (metadata.pages ?? 1) !== 1) throw new Error("Invalid image format");
      output = await source
        .rotate()
        .resize(2048, 2048, { fit: "inside", withoutEnlargement: true })
        .flatten({ background: "#ffffff" })
        .jpeg({ quality: 85 })
        .toBuffer({ resolveWithObject: true });
    } catch {
      throw new BadRequestException("The image could not be decoded");
    }
    const id = randomUUID();
    const key = `goods-images/${id}.jpg`;
    await this.storage.put(location, key, output.data, "image/jpeg", "inline");
    try {
      await this.prisma.client.$transaction(async (tx) => {
        const rows = await tx.$queryRaw<{ id: string }[]>`
          SELECT "id" FROM "goods_listings" WHERE "id" = ${goodsId}::uuid
            AND "seller_user_id" = ${userId}::uuid AND "status" = 'DRAFT' AND "deleted_at" IS NULL FOR UPDATE
        `;
        if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Goods draft not found");
        const images = await tx.goodsImage.findMany({ where: { goodsId }, select: { sortOrder: true, isCover: true } });
        if (images.length >= 12) throw new BadRequestException("A goods listing may have at most 12 photos");
        await tx.goodsImage.create({
          data: {
            id,
            goodsId,
            storageKey: key,
            width: output.info.width,
            height: output.info.height,
            sortOrder: images.reduce((max, image) => Math.max(max, image.sortOrder), -1) + 1,
            isCover: images.length === 0,
          },
        });
        await tx.auditLog.create({
          data: {
            actorUserId: userId,
            action: "GOODS_IMAGE_UPLOADED",
            entityType: "GOODS_LISTING",
            entityId: goodsId,
            metadata: { imageId: id },
          },
        });
      });
    } catch (error) {
      await this.storage.remove(location, key).catch(() => undefined);
      throw error;
    }
    return { id };
  }

  async draft(userId: string, goodsId: string): Promise<GoodsImageListResponse> {
    const draft = await this.prisma.client.goodsListing.findFirst({
      where: { id: goodsId, sellerUserId: userId, status: "DRAFT", deletedAt: null },
      select: { id: true },
    });
    if (!draft) throw new ApplicationError("NOT_FOUND", "Goods draft not found");
    return this.response(
      await this.prisma.client.goodsImage.findMany({ where: { goodsId }, orderBy: { sortOrder: "asc" } }),
    );
  }

  async public(goodsId: string): Promise<GoodsImageListResponse> {
    if (this.config.get<string>("LISTING_IMAGES_ENABLED") !== "true") return { items: [] };
    const eligible = await this.prisma.client.goodsListing.findFirst({
      where: {
        id: goodsId,
        status: "PUBLISHED",
        deletedAt: null,
        expiresAt: { gt: new Date() },
        seller: {
          status: "ACTIVE",
          deletedAt: null,
          emailVerifiedAt: { not: null },
          phoneVerifiedAt: { not: null },
          roles: { some: { role: { in: ["OWNER", "DEALER"] } }, none: { role: "ADMIN" } },
        },
      },
      select: { id: true },
    });
    if (!eligible) throw new ApplicationError("NOT_FOUND", "Goods listing not found");
    return this.response(
      await this.prisma.client.goodsImage.findMany({ where: { goodsId }, orderBy: { sortOrder: "asc" } }),
      3600,
    );
  }

  async publicCovers(goodsIds: string[]) {
    if (goodsIds.length === 0 || this.config.get<string>("LISTING_IMAGES_ENABLED") !== "true") {
      return new Map<string, { url: string; expiresInSeconds: number }>();
    }
    const rows = await this.prisma.client.goodsImage.findMany({
      where: { goodsId: { in: goodsIds }, isCover: true },
      select: { goodsId: true, storageKey: true },
    });
    try {
      const location = this.location();
      const entries = await Promise.all(
        rows.map(
          async (image) =>
            [
              image.goodsId,
              {
                url: await this.storage.signedReadUrl(location, image.storageKey, "image/jpeg", "inline", 3600),
                expiresInSeconds: 3600,
              },
            ] as const,
        ),
      );
      return new Map(entries);
    } catch {
      this.logger.warn("Goods cover photos are unavailable; continuing without thumbnails");
      return new Map();
    }
  }

  async remove(userId: string, goodsId: string, imageId: string): Promise<void> {
    const location = this.location();
    const key = await this.prisma.client.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "goods_listings" WHERE "id" = ${goodsId}::uuid
          AND "seller_user_id" = ${userId}::uuid AND "status" = 'DRAFT' AND "deleted_at" IS NULL FOR UPDATE
      `;
      if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Goods draft not found");
      const image = await tx.goodsImage.findFirst({ where: { id: imageId, goodsId } });
      if (!image) throw new BadRequestException("Goods photo not found");
      await tx.goodsImage.delete({ where: { id: imageId } });
      if (image.isCover) {
        const next = await tx.goodsImage.findFirst({ where: { goodsId }, orderBy: { sortOrder: "asc" } });
        if (next) await tx.goodsImage.update({ where: { id: next.id }, data: { isCover: true } });
      }
      await tx.auditLog.create({
        data: {
          actorUserId: userId,
          action: "GOODS_IMAGE_DELETED",
          entityType: "GOODS_LISTING",
          entityId: goodsId,
          metadata: { imageId },
        },
      });
      return image.storageKey;
    });
    await this.storage.remove(location, key);
  }

  async cover(userId: string, goodsId: string, imageId: string): Promise<void> {
    await this.prisma.client.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "goods_listings" WHERE "id" = ${goodsId}::uuid
          AND "seller_user_id" = ${userId}::uuid AND "status" = 'DRAFT' AND "deleted_at" IS NULL FOR UPDATE
      `;
      if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Goods draft not found");
      const image = await tx.goodsImage.findFirst({ where: { id: imageId, goodsId }, select: { id: true } });
      if (!image) throw new BadRequestException("Goods photo not found");
      await tx.goodsImage.updateMany({ where: { goodsId }, data: { isCover: false } });
      await tx.goodsImage.update({ where: { id: imageId }, data: { isCover: true } });
    });
  }

  private async response(
    rows: Array<{ id: string; storageKey: string; sortOrder: number; isCover: boolean; width: number; height: number }>,
    expiresInSeconds = 60,
  ): Promise<GoodsImageListResponse> {
    const location = this.location();
    return {
      items: await Promise.all(
        rows.map(async (image) => ({
          id: image.id,
          sortOrder: image.sortOrder,
          isCover: image.isCover,
          width: image.width,
          height: image.height,
          url: await this.storage.signedReadUrl(location, image.storageKey, "image/jpeg", "inline", expiresInSeconds),
          expiresInSeconds,
        })),
      ),
    };
  }
}
