import { Injectable } from "@nestjs/common";

import type { ListingDuplicateReportCreate, ListingDuplicateReportResponse } from "@repo/contracts";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

type ReportRow = Omit<ListingDuplicateReportResponse, "createdAt"> & { createdAt: Date };

@Injectable()
export class PrismaListingReportsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(listingId: string, input: ListingDuplicateReportCreate, reporterUserId?: string): Promise<ReportRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const listings = await transaction.$queryRaw<{ id: string; sellerUserId: string }[]>`
        SELECT listing."id", listing."seller_user_id" AS "sellerUserId"
        FROM "listings" AS listing
        JOIN "users" AS seller ON seller."id" = listing."seller_user_id"
        WHERE listing."id" = ${listingId}::uuid
          AND listing."status" = 'PUBLISHED'
          AND listing."deleted_at" IS NULL
          AND (listing."expires_at" IS NULL OR listing."expires_at" > statement_timestamp())
          AND seller."status" = 'ACTIVE'
          AND seller."deleted_at" IS NULL
        FOR SHARE OF listing, seller
      `;
      const listing = listings[0];
      if (!listing) {
        throw new ApplicationError("NOT_FOUND", "Listing not found or unavailable for reporting");
      }
      if (reporterUserId === listing.sellerUserId) {
        throw new ApplicationError("FORBIDDEN", "You cannot report your own listing");
      }

      const report = await transaction.report.create({
        data: {
          reporterUserId: reporterUserId ?? null,
          targetType: "LISTING",
          targetId: listing.id,
          reason: "DUPLICATE_LISTING",
          status: "OPEN",
          description: input.description ?? null,
        },
        select: { id: true, status: true, createdAt: true },
      });

      await transaction.auditLog.create({
        data: {
          actorUserId: reporterUserId ?? null,
          action: "LISTING_DUPLICATE_REPORTED",
          entityType: "REPORT",
          entityId: report.id,
          metadata: { listingId: listing.id, reason: "DUPLICATE_LISTING" },
        },
      });

      const row: ReportRow = { ...report, status: "OPEN" };
      return row;
    });
  }
}
