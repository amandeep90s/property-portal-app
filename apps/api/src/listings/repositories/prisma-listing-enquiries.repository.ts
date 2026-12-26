import { createHash } from "node:crypto";

import { Injectable } from "@nestjs/common";

import {
  ADMIN_VISIBLE_LISTING_CONSENT_VERSION,
  type EnquiryCreateInput,
  type SellerEnquiryQuery,
  type SellerEnquiryStatusInput,
} from "@repo/contracts";
import { appendOutboxEvent, ENQUIRY_NOTIFICATION_REQUESTED_EVENT, Prisma } from "@repo/db";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

const PHONE_ENQUIRY_WINDOW_MS = 24 * 60 * 60 * 1_000;
const MAX_PHONE_ENQUIRIES_PER_WINDOW = 5;

type Transaction = Prisma.TransactionClient;

interface PublicSellerRow {
  id: string;
  sellerUserId: string;
  sellerName: string | null;
  sellerPhone: string | null;
  phoneVerifiedAt: Date | null;
}

@Injectable()
export class PrismaListingEnquiriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(slug: string, input: EnquiryCreateInput, customerUserId?: string) {
    return this.prisma.client.$transaction(async (transaction) => {
      const listings = await transaction.$queryRaw<PublicSellerRow[]>`
        SELECT listing."id", listing."seller_user_id" AS "sellerUserId",
          profile."full_name" AS "sellerName", seller."phone" AS "sellerPhone",
          seller."phone_verified_at" AS "phoneVerifiedAt"
        FROM "listings" listing
        JOIN "users" seller ON seller."id" = listing."seller_user_id"
        LEFT JOIN "user_profiles" profile ON profile."user_id" = seller."id"
        WHERE listing."slug" = ${slug}
          AND listing."status" = 'PUBLISHED'
          AND listing."deleted_at" IS NULL
          AND (listing."expires_at" IS NULL OR listing."expires_at" > statement_timestamp())
          AND seller."status" = 'ACTIVE'
          AND seller."deleted_at" IS NULL
        FOR SHARE OF listing, seller
      `;
      const listing = listings[0];
      if (!listing) throw new ApplicationError("NOT_FOUND", "Listing not found");
      if (customerUserId === listing.sellerUserId || input.customerPhone === listing.sellerPhone) {
        throw new ApplicationError("FORBIDDEN", "You cannot enquire about your own listing");
      }
      const sellerName = listing.sellerName;
      const sellerPhone = listing.sellerPhone;
      if (!sellerName || !sellerPhone || !listing.phoneVerifiedAt || !/^\+[1-9]\d{7,14}$/.test(sellerPhone)) {
        throw new ApplicationError("NOT_FOUND", "Seller contact is unavailable");
      }

      const phoneLockKey = createHash("sha256").update(`enquiry-phone:${input.customerPhone}`).digest("hex");
      await transaction.$queryRaw`
        SELECT 1 AS "locked" FROM pg_advisory_xact_lock(hashtextextended(${phoneLockKey}, 0))
      `;

      const clocks = await transaction.$queryRaw<{ now: Date }[]>`
        SELECT statement_timestamp() AS "now"
      `;
      const now = clocks[0]?.now;
      if (!now) throw new Error("Could not read database time");
      const windowStart = new Date(now.getTime() - PHONE_ENQUIRY_WINDOW_MS);

      const previousEnquiries = await transaction.$queryRaw<{ id: string; contactRevealedAt: Date }[]>`
        SELECT "id", "contact_revealed_at" AS "contactRevealedAt"
        FROM "enquiries"
        WHERE "listing_id" = ${listing.id}::uuid
          AND "customer_phone" = ${input.customerPhone}
          AND "contact_revealed_at" IS NOT NULL
          AND "created_at" >= ${windowStart}
        ORDER BY "created_at" DESC, "id" DESC
        LIMIT 1
      `;
      const previousEnquiry = previousEnquiries[0];
      if (previousEnquiry) {
        return {
          id: previousEnquiry.id,
          contactRevealedAt: previousEnquiry.contactRevealedAt,
          seller: {
            name: sellerName,
            phone: sellerPhone,
            whatsappUrl: `https://wa.me/${sellerPhone.slice(1)}`,
          },
        };
      }

      const phoneEnquiries = await transaction.$queryRaw<{ count: number }[]>`
        SELECT (
          (SELECT count(*) FROM "enquiries"
            WHERE "customer_phone" = ${input.customerPhone}
              AND "contact_revealed_at" IS NOT NULL AND "created_at" >= ${windowStart}) +
          (SELECT count(*) FROM "goods_enquiries"
            WHERE "customer_phone" = ${input.customerPhone} AND "created_at" >= ${windowStart})
        )::int AS "count"
      `;
      if (!phoneEnquiries[0]) throw new Error("Could not count enquiries");
      if (phoneEnquiries[0].count >= MAX_PHONE_ENQUIRIES_PER_WINDOW) {
        throw new ApplicationError("RATE_LIMITED", "Too many enquiries for this phone number. Try again later.");
      }

      const enquiry = await transaction.enquiry.create({
        data: {
          listingId: listing.id,
          sellerUserId: listing.sellerUserId,
          customerUserId: customerUserId ?? null,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          customerEmail: input.customerEmail ?? null,
          message: input.message ?? null,
          consent: true,
          consentAt: now,
          consentNoticeVersion: input.consentNoticeVersion,
          adminAccessConsent: input.consentNoticeVersion === ADMIN_VISIBLE_LISTING_CONSENT_VERSION,
          marketingOptIn: input.marketingOptIn,
          marketingOptInAt: input.marketingOptIn ? now : null,
          contactRevealedAt: now,
          source: "listing",
          createdAt: now,
        },
        select: { id: true },
      });

      const notification = await transaction.notification.create({
        data: {
          userId: listing.sellerUserId,
          channel: "EMAIL",
          type: "ENQUIRY_RECEIVED",
          payload: { enquiryId: enquiry.id },
        },
        select: { id: true },
      });

      await appendOutboxEvent(transaction, {
        aggregateType: "ENQUIRY",
        aggregateId: enquiry.id,
        eventType: ENQUIRY_NOTIFICATION_REQUESTED_EVENT,
        payload: { notificationId: notification.id },
      });

      await transaction.auditLog.create({
        data: {
          actorUserId: customerUserId ?? null,
          action: "ENQUIRY_CONTACT_REVEALED",
          entityType: "ENQUIRY",
          entityId: enquiry.id,
          metadata: { listingId: listing.id, source: "listing" },
        },
      });

      return {
        id: enquiry.id,
        contactRevealedAt: now,
        seller: {
          name: sellerName,
          phone: sellerPhone,
          whatsappUrl: `https://wa.me/${sellerPhone.slice(1)}`,
        },
      };
    });
  }

  async listForSeller(userId: string, query: SellerEnquiryQuery) {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.assertSeller(transaction, userId);
      const rows = await transaction.enquiry.findMany({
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
          listing: { select: { id: true, slug: true, title: true } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize + 1,
      });

      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SELLER_ENQUIRIES_VIEWED",
          entityType: "ENQUIRY",
          metadata: {
            page: query.page,
            pageSize: query.pageSize,
            enquiryIds: rows.slice(0, query.pageSize).map((row) => row.id),
          },
        },
      });
      return rows;
    });
  }

  async updateStatus(userId: string, id: string, input: SellerEnquiryStatusInput) {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.assertSeller(transaction, userId);
      const rows = await transaction.$queryRaw<{ id: string; status: string }[]>`
        SELECT "id", "seller_response_status" AS "status"
        FROM "enquiries"
        WHERE "id" = ${id}::uuid AND "seller_user_id" = ${userId}::uuid
        FOR UPDATE
      `;
      const enquiry = rows[0];
      if (!enquiry) throw new ApplicationError("NOT_FOUND", "Enquiry not found");

      const updated = await transaction.enquiry.update({
        where: { id },
        data: { sellerResponseStatus: input.status },
        select: { id: true, sellerResponseStatus: true, updatedAt: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "ENQUIRY_STATUS_CHANGED",
          entityType: "ENQUIRY",
          entityId: id,
          metadata: { from: enquiry.status, to: input.status },
        },
      });
      return updated;
    });
  }

  private async assertSeller(transaction: Transaction, userId: string): Promise<void> {
    const users = await transaction.$queryRaw<{ status: string; emailVerifiedAt: Date | null }[]>`
      SELECT "status", "email_verified_at" AS "emailVerifiedAt"
      FROM "users" WHERE "id" = ${userId}::uuid FOR SHARE
    `;
    const user = users[0];
    if (!user || user.status !== "ACTIVE" || !user.emailVerifiedAt) {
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
