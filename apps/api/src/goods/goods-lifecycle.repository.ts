import { Injectable } from "@nestjs/common";

import {
  goodsOfferSchema,
  type SellerGoodsLifecycleAction,
  sellerGoodsLifecycleListResponseSchema,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { ApplicationError } from "@/common/errors/application-error.js";
import { lockSellerCapability } from "@/common/lock-seller-capability.js";
import { GoodsImagesService } from "@/goods/goods-images.service.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

@Injectable()
export class GoodsLifecycleRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly images: GoodsImagesService,
  ) {}

  async list(userId: string, query: { page: number; pageSize: number; q?: string; sort: string }) {
    const { page, pageSize, q, sort } = query;
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSellerCapability(transaction, userId);
      const where: Prisma.GoodsListingWhereInput = {
        sellerUserId: userId,
        deletedAt: null,
        status: { in: ["PUBLISHED", "PAUSED", "SOLD", "RENTED", "EXPIRED"] },
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" as const } },
                { description: { contains: q, mode: "insensitive" as const } },
              ],
            }
          : {}),
      };
      const total = await transaction.goodsListing.count({ where });
      const rows = await transaction.goodsListing.findMany({
        where,
        select: {
          id: true,
          title: true,
          categoryDetails: true,
          offer: true,
          cityName: true,
          stateName: true,
          status: true,
          expiresAt: true,
          updatedAt: true,
        },
        orderBy:
          sort === "UPDATED_ASC"
            ? [{ updatedAt: "asc" }, { id: "asc" }]
            : sort === "TITLE_ASC"
              ? [{ title: "asc" }, { id: "asc" }]
              : sort === "TITLE_DESC"
                ? [{ title: "desc" }, { id: "desc" }]
                : [{ updatedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize + 1,
      });
      const items = rows.slice(0, pageSize).map((row) => ({
        ...row,
        expiresAt: row.expiresAt?.toISOString() ?? null,
        updatedAt: row.updatedAt.toISOString(),
        coverImage: null,
      }));
      const covers = await this.images.publicCovers(items.map((item) => item.id));
      return sellerGoodsLifecycleListResponseSchema.parse({
        items: items.map((item) => ({ ...item, coverImage: covers.get(item.id) ?? null })),
        page,
        pageSize,
        hasMore: rows.length > pageSize,
        total,
      });
    });
  }

  async transition(userId: string, id: string, input: SellerGoodsLifecycleAction) {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSellerCapability(transaction, userId);
      const rows = await transaction.$queryRaw<{ status: string; offer: unknown; expired: boolean }[]>`
        SELECT "status"::text AS "status", "offer",
          COALESCE("expires_at" <= statement_timestamp(), true) AS "expired"
        FROM "goods_listings"
        WHERE "id" = ${id}::uuid AND "seller_user_id" = ${userId}::uuid
          AND "deleted_at" IS NULL
        FOR UPDATE
      `;
      const listing = rows[0];
      if (!listing) throw new ApplicationError("NOT_FOUND", "Goods listing not found");
      const offer = goodsOfferSchema.parse(listing.offer);
      let nextStatus: "DRAFT" | "PUBLISHED" | "PAUSED" | "SOLD" | "RENTED";
      if (input.action === "RENEW" && listing.status === "EXPIRED") {
        nextStatus = "DRAFT";
      } else if (listing.expired && (listing.status === "PUBLISHED" || listing.status === "PAUSED")) {
        throw new ApplicationError("CONFLICT", "This goods listing has expired");
      } else if (input.action === "PAUSE" && listing.status === "PUBLISHED") {
        nextStatus = "PAUSED";
      } else if (input.action === "CONFIRM_AVAILABLE" && listing.status === "PAUSED") {
        const sellers = await transaction.$queryRaw<{ eligible: boolean }[]>`
          SELECT "status" = 'ACTIVE' AND "deleted_at" IS NULL AND "email_verified_at" IS NOT NULL
            AND "phone_verified_at" IS NOT NULL
            AND EXISTS (SELECT 1 FROM "user_profiles" WHERE "user_id" = ${userId}::uuid) AS "eligible"
          FROM "users" WHERE "id" = ${userId}::uuid
        `;
        if (!sellers[0]?.eligible) {
          throw new ApplicationError("CONFLICT", "The seller is no longer eligible to publish goods");
        }
        nextStatus = "PUBLISHED";
      } else if (
        input.action === "MARK_SOLD" &&
        (listing.status === "PUBLISHED" || listing.status === "PAUSED") &&
        offer.type === "SALE"
      ) {
        nextStatus = "SOLD";
      } else if (
        input.action === "MARK_RENTED" &&
        (listing.status === "PUBLISHED" || listing.status === "PAUSED") &&
        offer.type === "RENT"
      ) {
        nextStatus = "RENTED";
      } else {
        throw new ApplicationError("CONFLICT", "This goods listing cannot make the requested transition");
      }

      const updated = await transaction.goodsListing.update({
        where: { id },
        data: { status: nextStatus, ...(nextStatus === "DRAFT" ? { expiresAt: null, moderationReason: null } : {}) },
        select: { id: true, updatedAt: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "GOODS_LIFECYCLE_CHANGED",
          entityType: "GOODS_LISTING",
          entityId: id,
          metadata: { from: listing.status, to: nextStatus, action: input.action },
        },
      });
      return { id: updated.id, status: nextStatus, updatedAt: updated.updatedAt.toISOString() };
    });
  }
}
