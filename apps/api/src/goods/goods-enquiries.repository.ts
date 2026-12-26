import { createHash } from "node:crypto";

import { Injectable } from "@nestjs/common";

import {
  type GoodsEnquiryCreateInput,
  sellerGoodsEnquiryListResponseSchema,
  type SellerGoodsEnquiryQuery,
  type SellerGoodsEnquiryStatusInput,
} from "@repo/contracts";
import { appendOutboxEvent, GOODS_ENQUIRY_NOTIFICATION_REQUESTED_EVENT, Prisma } from "@repo/db";
import { ApplicationError } from "@/common/errors/application-error.js";
import { eligibleGoodsSeller } from "@/goods/goods-discovery.repository.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

@Injectable()
export class GoodsEnquiriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(id: string, input: GoodsEnquiryCreateInput, customerUserId?: string) {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<
        {
          sellerUserId: string;
          sellerName: string;
          sellerPhone: string | null;
        }[]
      >(Prisma.sql`
        SELECT listing."seller_user_id" AS "sellerUserId",
          profile."full_name" AS "sellerName", seller."phone" AS "sellerPhone"
        FROM "goods_listings" listing
        JOIN "users" seller ON seller."id" = listing."seller_user_id"
        JOIN "user_profiles" profile ON profile."user_id" = seller."id"
        WHERE listing."id" = ${id}::uuid AND listing."status" = 'PUBLISHED'
          AND listing."expires_at" > statement_timestamp()
          AND listing."deleted_at" IS NULL AND ${eligibleGoodsSeller}
        FOR SHARE OF listing, seller
      `);
      const listing = rows[0];
      if (!listing) throw new ApplicationError("NOT_FOUND", "Goods listing not found");
      if (customerUserId === listing.sellerUserId || input.customerPhone === listing.sellerPhone) {
        throw new ApplicationError("FORBIDDEN", "You cannot enquire about your own goods");
      }
      if (!listing.sellerPhone || !/^\+[1-9]\d{7,14}$/.test(listing.sellerPhone)) {
        throw new ApplicationError("NOT_FOUND", "Seller contact is unavailable");
      }
      const sellerPhone = listing.sellerPhone;
      const lockKey = createHash("sha256").update(`enquiry-phone:${input.customerPhone}`).digest("hex");
      await transaction.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`;
      const clocks = await transaction.$queryRaw<{ now: Date }[]>`SELECT statement_timestamp() AS "now"`;
      const now = clocks[0]?.now;
      if (!now) throw new Error("Could not read database time");
      const windowStart = new Date(now.getTime() - 24 * 60 * 60 * 1_000);
      const previous = await transaction.goodsEnquiry.findFirst({
        where: { goodsListingId: id, customerPhone: input.customerPhone, createdAt: { gte: windowStart } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { id: true, contactRevealedAt: true },
      });
      if (previous) {
        return {
          id: previous.id,
          contactRevealedAt: previous.contactRevealedAt.toISOString(),
          seller: { name: listing.sellerName, phone: sellerPhone },
        };
      }
      const counts = await transaction.$queryRaw<{ count: number }[]>`
        SELECT (
          (SELECT count(*) FROM "enquiries"
            WHERE "customer_phone" = ${input.customerPhone}
              AND "contact_revealed_at" IS NOT NULL AND "created_at" >= ${windowStart}) +
          (SELECT count(*) FROM "goods_enquiries"
            WHERE "customer_phone" = ${input.customerPhone} AND "created_at" >= ${windowStart})
        )::int AS "count"
      `;
      if (!counts[0]) throw new Error("Could not count enquiries");
      if (counts[0].count >= 5)
        throw new ApplicationError("RATE_LIMITED", "Too many enquiries for this phone number. Try again later.");

      const enquiry = await transaction.goodsEnquiry.create({
        data: {
          goodsListingId: id,
          sellerUserId: listing.sellerUserId,
          customerUserId: customerUserId ?? null,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          customerEmail: input.customerEmail ?? null,
          message: input.message ?? null,
          consent: true,
          consentAt: now,
          consentNoticeVersion: input.consentNoticeVersion,
          marketingOptIn: input.marketingOptIn,
          marketingOptInAt: input.marketingOptIn ? now : null,
          contactRevealedAt: now,
          createdAt: now,
        },
        select: { id: true },
      });
      const notification = await transaction.notification.create({
        data: {
          userId: listing.sellerUserId,
          channel: "EMAIL",
          type: "GOODS_ENQUIRY_RECEIVED",
          payload: { goodsEnquiryId: enquiry.id },
        },
        select: { id: true },
      });
      await appendOutboxEvent(transaction, {
        aggregateType: "GOODS_ENQUIRY",
        aggregateId: enquiry.id,
        eventType: GOODS_ENQUIRY_NOTIFICATION_REQUESTED_EVENT,
        payload: { notificationId: notification.id },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: customerUserId ?? null,
          action: "GOODS_ENQUIRY_CONTACT_REVEALED",
          entityType: "GOODS_ENQUIRY",
          entityId: enquiry.id,
          metadata: { goodsListingId: id },
        },
      });
      return {
        id: enquiry.id,
        contactRevealedAt: now.toISOString(),
        seller: { name: listing.sellerName, phone: sellerPhone },
      };
    });
  }

  async listForSeller(userId: string, query: SellerGoodsEnquiryQuery) {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.assertSeller(transaction, userId);
      const rows = await transaction.goodsEnquiry.findMany({
        where: { sellerUserId: userId },
        select: {
          id: true,
          customerName: true,
          customerPhone: true,
          customerEmail: true,
          message: true,
          sellerResponseStatus: true,
          contactRevealedAt: true,
          createdAt: true,
          listing: { select: { id: true, title: true } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize + 1,
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SELLER_GOODS_ENQUIRIES_VIEWED",
          entityType: "GOODS_ENQUIRY",
          metadata: {
            page: query.page,
            pageSize: query.pageSize,
            enquiryIds: rows.slice(0, query.pageSize).map((row) => row.id),
          },
        },
      });
      return sellerGoodsEnquiryListResponseSchema.parse({
        items: rows.slice(0, query.pageSize).map((row) => ({
          id: row.id,
          listing: row.listing,
          customerName: row.customerName,
          customerPhone: row.customerPhone,
          customerEmail: row.customerEmail,
          message: row.message,
          status: row.sellerResponseStatus,
          contactRevealedAt: row.contactRevealedAt.toISOString(),
          createdAt: row.createdAt.toISOString(),
        })),
        page: query.page,
        pageSize: query.pageSize,
        hasMore: rows.length > query.pageSize,
      });
    });
  }

  async updateStatus(userId: string, id: string, input: SellerGoodsEnquiryStatusInput) {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.assertSeller(transaction, userId);
      const rows = await transaction.$queryRaw<{ status: string }[]>`
        SELECT "seller_response_status" AS "status" FROM "goods_enquiries"
        WHERE "id" = ${id}::uuid AND "seller_user_id" = ${userId}::uuid FOR UPDATE
      `;
      if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Enquiry not found");
      const result = await transaction.goodsEnquiry.update({
        where: { id },
        data: { sellerResponseStatus: input.status },
        select: { updatedAt: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "GOODS_ENQUIRY_STATUS_CHANGED",
          entityType: "GOODS_ENQUIRY",
          entityId: id,
          metadata: { from: rows[0].status, to: input.status },
        },
      });
      return { id, status: input.status, updatedAt: result.updatedAt.toISOString() };
    });
  }

  private async assertSeller(transaction: Prisma.TransactionClient, userId: string) {
    const users = await transaction.$queryRaw<
      { status: string; emailVerifiedAt: Date | null; deletedAt: Date | null }[]
    >`
      SELECT "status", "email_verified_at" AS "emailVerifiedAt", "deleted_at" AS "deletedAt"
      FROM "users" WHERE "id" = ${userId}::uuid FOR SHARE
    `;
    if (!users[0] || users[0].status !== "ACTIVE" || users[0].deletedAt || !users[0].emailVerifiedAt) {
      throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
    }
    const roles = await transaction.$queryRaw<{ role: string }[]>`
      SELECT "role" FROM "user_roles" WHERE "user_id" = ${userId}::uuid FOR SHARE
    `;
    if (
      roles.some(({ role }) => role === "ADMIN") ||
      !roles.some(({ role }) => role === "OWNER" || role === "DEALER")
    ) {
      throw new ApplicationError("CAPABILITY_REQUIRED", "An owner or dealer capability is required");
    }
  }
}
