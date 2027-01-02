import { Injectable, Logger } from "@nestjs/common";

import type { ListingMediaCleanupMode } from "@repo/db";
import { appendOutboxEvent, LISTING_MEDIA_CLEANUP_REQUESTED_EVENT, Prisma } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

type Transaction = Prisma.TransactionClient;
interface ImageQueryRow {
  imageId: string | null;
  storageKey: string | null;
  sortOrder: number | null;
  isCover: boolean | null;
  width: number | null;
  height: number | null;
}

function imagesFromRows(rows: ImageQueryRow[]) {
  return rows.flatMap((row) => {
    if (row.imageId === null) return [];
    if (row.storageKey === null || row.sortOrder === null || row.isCover === null) {
      throw new Error("Stored listing image is invalid");
    }
    return [
      {
        id: row.imageId,
        storageKey: row.storageKey,
        sortOrder: row.sortOrder,
        isCover: row.isCover,
        width: row.width,
        height: row.height,
      },
    ];
  });
}

async function lockDraft(tx: Transaction, userId: string, listingId: string): Promise<void> {
  const users = await tx.$queryRaw<{ status: string; emailVerifiedAt: Date | null }[]>`
    SELECT "status", "email_verified_at" AS "emailVerifiedAt" FROM "users"
    WHERE "id" = ${userId}::uuid AND "deleted_at" IS NULL FOR UPDATE
  `;
  if (!users[0] || users[0].status !== "ACTIVE" || !users[0].emailVerifiedAt) {
    throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
  }
  const roles = await tx.$queryRaw<{ role: string }[]>`
    SELECT "role" FROM "user_roles" WHERE "user_id" = ${userId}::uuid FOR SHARE
  `;
  if (
    roles.some((item) => item.role === "ADMIN") ||
    !roles.some((item) => item.role === "OWNER" || item.role === "DEALER")
  ) {
    throw new ApplicationError("CAPABILITY_REQUIRED", "An owner or dealer capability is required");
  }
  const drafts = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "listings" WHERE "id" = ${listingId}::uuid
      AND "seller_user_id" = ${userId}::uuid AND "status" = 'DRAFT'
      AND "deleted_at" IS NULL FOR UPDATE
  `;
  if (!drafts[0]) throw new ApplicationError("NOT_FOUND", "Listing draft not found");
}

@Injectable()
export class PrismaListingImagesRepository {
  private readonly logger = new Logger(PrismaListingImagesRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  async listSellerCovers(userId: string, listingIds: string[]) {
    if (listingIds.length === 0) return [];
    return this.prisma.client.listingImage.findMany({
      where: { listingId: { in: listingIds }, isCover: true, listing: { sellerUserId: userId, deletedAt: null } },
      select: { listingId: true, storageKey: true, listing: { select: { status: true } } },
    });
  }

  async add(
    userId: string,
    listingId: string,
    image: { id: string; key: string; width: number; height: number; perceptualHash: string },
    save: () => Promise<void>,
    cleanup: () => Promise<void>,
  ): Promise<void> {
    let callbackCompleted = false;
    await this.prisma.client
      .$transaction(
        async (tx) => {
          await lockDraft(tx, userId, listingId);
          const current = await tx.listingImage.findMany({
            where: { listingId },
            select: { sortOrder: true, isCover: true },
          });
          if (current.length >= 20) {
            throw new ApplicationError("CONFLICT", "A listing may have at most 20 images");
          }
          try {
            await save();
            await tx.listingImage.create({
              data: {
                id: image.id,
                listingId,
                storageKey: image.key,
                width: image.width,
                height: image.height,
                perceptualHash: image.perceptualHash,
                sortOrder: current.reduce((max, row) => Math.max(max, row.sortOrder), -1) + 1,
                isCover: !current.some((row) => row.isCover),
              },
            });
            await tx.$executeRaw`
              UPDATE "listings" SET "duplicate_match_revision" = "duplicate_match_revision" + 1
              WHERE "id" = ${listingId}::uuid
            `;
            await tx.auditLog.create({
              data: {
                actorUserId: userId,
                action: "LISTING_IMAGE_UPLOADED",
                entityType: "LISTING",
                entityId: listingId,
                metadata: { imageId: image.id },
              },
            });
          } catch (error: unknown) {
            this.logger.warn(`Image upload failed; reconcile image ${image.id}`);
            try {
              await cleanup();
            } catch {
              this.logger.error(`Image upload cleanup failed for image ${image.id}`);
              throw new ApplicationError("SERVICE_UNAVAILABLE", "Image upload cleanup requires operator attention");
            }
            throw error;
          }
          callbackCompleted = true;
        },
        { timeout: 30_000 },
      )
      .catch((error: unknown) => {
        if (callbackCompleted) {
          this.logger.error(`Image upload commit outcome requires reconciliation for image ${image.id}`);
        }
        throw error;
      });
  }

  async listDraft(userId: string, listingId: string) {
    return this.prisma.client.$transaction(async (tx) => {
      await lockDraft(tx, userId, listingId);
      return tx.listingImage.findMany({ where: { listingId }, orderBy: { sortOrder: "asc" } });
    });
  }

  async listForPublicMedia(listingId: string) {
    return this.prisma.client.listingImage.findMany({
      where: { listingId },
      select: { id: true, storageKey: true },
      orderBy: { sortOrder: "asc" },
    });
  }

  async shouldProcessMediaCleanup(listingId: string, mode: ListingMediaCleanupMode): Promise<boolean> {
    if (mode === "REMOVE_ALL") return true;
    const listing = await this.prisma.client.listing.findUnique({
      where: { id: listingId },
      select: { status: true },
    });
    if (!listing) return false;
    if (mode === "REMOVE_PRIVATE") return listing.status === "PUBLISHED";
    if (mode === "RESTORE_PRIVATE") {
      return listing.status === "PAUSED" || listing.status === "PENDING_REVIEW" || listing.status === "UNDER_REVIEW";
    }
    return listing.status !== "PUBLISHED";
  }

  async scheduleMediaCleanup(listingId: string, imageIds: string[], mode: ListingMediaCleanupMode): Promise<void> {
    if (imageIds.length === 0) return;
    await this.prisma.client.$transaction((tx) =>
      appendOutboxEvent(tx, {
        aggregateType: "LISTING",
        aggregateId: listingId,
        eventType: LISTING_MEDIA_CLEANUP_REQUESTED_EVENT,
        payload: { imageIds, mode },
      }),
    );
  }

  async remove(userId: string, listingId: string, imageId: string): Promise<string> {
    return this.prisma.client.$transaction(async (tx) => {
      await lockDraft(tx, userId, listingId);
      const image = await tx.listingImage.findFirst({ where: { id: imageId, listingId } });
      if (!image) throw new ApplicationError("NOT_FOUND", "Listing image not found");
      await tx.listingImage.delete({ where: { id: imageId } });
      await tx.$executeRaw`
        UPDATE "listings" SET "duplicate_match_revision" = "duplicate_match_revision" + 1
        WHERE "id" = ${listingId}::uuid
      `;
      if (image.isCover) {
        const next = await tx.listingImage.findFirst({
          where: { listingId },
          orderBy: { sortOrder: "asc" },
        });
        if (next) await tx.listingImage.update({ where: { id: next.id }, data: { isCover: true } });
      }
      await tx.auditLog.create({
        data: {
          actorUserId: userId,
          action: "LISTING_IMAGE_DELETED",
          entityType: "LISTING",
          entityId: listingId,
          metadata: { imageId },
        },
      });
      return image.storageKey;
    });
  }

  async clearForReupload(userId: string, listingId: string) {
    return this.prisma.client.$transaction(async (tx) => {
      await lockDraft(tx, userId, listingId);
      const images = await tx.listingImage.findMany({
        where: { listingId },
        select: { id: true, storageKey: true },
      });
      if (images.length === 0) return [];
      await tx.listingImage.deleteMany({ where: { listingId } });
      await tx.$executeRaw`
        UPDATE "listings" SET "duplicate_match_revision" = "duplicate_match_revision" + 1
        WHERE "id" = ${listingId}::uuid
      `;
      await tx.auditLog.create({
        data: {
          actorUserId: userId,
          action: "LISTING_IMAGES_CLEARED_FOR_REUPLOAD",
          entityType: "LISTING",
          entityId: listingId,
          metadata: { imageCount: images.length },
        },
      });
      return images;
    });
  }

  async cover(userId: string, listingId: string, imageId: string): Promise<void> {
    await this.prisma.client.$transaction(async (tx) => {
      await lockDraft(tx, userId, listingId);
      const image = await tx.listingImage.findFirst({
        where: { id: imageId, listingId },
        select: { id: true },
      });
      if (!image) throw new ApplicationError("NOT_FOUND", "Listing image not found");
      await tx.listingImage.updateMany({
        where: { listingId, isCover: true },
        data: { isCover: false },
      });
      await tx.listingImage.update({ where: { id: imageId }, data: { isCover: true } });
      await tx.auditLog.create({
        data: {
          actorUserId: userId,
          action: "LISTING_IMAGE_COVER_SELECTED",
          entityType: "LISTING",
          entityId: listingId,
          metadata: { imageId },
        },
      });
    });
  }

  async listPublic(slug: string) {
    const rows = await this.prisma.client.$queryRaw<ImageQueryRow[]>`
      SELECT image."id" AS "imageId", image."storage_key" AS "storageKey",
        image."sort_order" AS "sortOrder", image."is_cover" AS "isCover",
        image."width", image."height"
      FROM "listings" AS listing
      JOIN "users" AS seller ON seller."id" = listing."seller_user_id"
      LEFT JOIN "listing_images" AS image ON image."listing_id" = listing."id"
      WHERE listing."slug" = ${slug} AND listing."status" = 'PUBLISHED'
        AND listing."deleted_at" IS NULL
        AND (listing."expires_at" IS NULL OR listing."expires_at" > statement_timestamp())
        AND seller."status" = 'ACTIVE' AND seller."deleted_at" IS NULL
      ORDER BY image."sort_order" ASC
    `;
    if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Listing not found");
    return imagesFromRows(rows);
  }

  async listReview(principal: AdminPrincipal, listingId: string) {
    return this.prisma.client.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<ImageQueryRow[]>(Prisma.sql`
        SELECT image."id" AS "imageId", image."storage_key" AS "storageKey",
          image."sort_order" AS "sortOrder", image."is_cover" AS "isCover",
          image."width", image."height"
        FROM "listings" AS listing
        LEFT JOIN "listing_images" AS image ON image."listing_id" = listing."id"
        WHERE listing."id" = ${listingId}::uuid AND listing."deleted_at" IS NULL
          AND listing."status" IN ('PENDING_REVIEW', 'UNDER_REVIEW')
          AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", {
            countryCode: Prisma.sql`listing."country_code"`,
            stateCode: Prisma.sql`listing."state_code"`,
            cityName: Prisma.sql`listing."city_name"`,
          })}
        ORDER BY image."sort_order" ASC
      `);
      if (!rows[0]) {
        throw new ApplicationError("NOT_FOUND", "Listing not found or unavailable for review");
      }
      await tx.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LISTING_IMAGES_VIEWED",
          entityType: "LISTING",
          entityId: listingId,
        },
      });
      return imagesFromRows(rows);
    });
  }
}
