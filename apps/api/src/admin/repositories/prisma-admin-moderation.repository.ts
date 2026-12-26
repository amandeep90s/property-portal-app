import { Injectable } from "@nestjs/common";

import type {
  AdminReportListResponse,
  AdminReportQuery,
  AdminReportResolution,
  AdminReportResolutionResponse,
  AdminReviewListResponse,
  AdminReviewQuery,
  AdminReviewStatus,
  AdminReviewStatusResponse,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

type ReviewRow = Omit<AdminReviewListResponse["items"][number], "createdAt"> & { createdAt: Date };
type ReportRow = Omit<AdminReportListResponse["items"][number], "createdAt"> & { createdAt: Date };

const reviewJoins = Prisma.sql`
  LEFT JOIN "listings" AS listing ON review."context_type" = 'LISTING'
    AND listing."id" = review."listing_id" AND listing."id" = review."context_id"
`;
const reportJoins = Prisma.sql`
  LEFT JOIN "reviews" AS review ON report."target_type" = 'REVIEW' AND review."id" = report."target_id"
  LEFT JOIN "listings" AS listing ON
    (report."target_type" = 'LISTING' AND listing."id" = report."target_id")
    OR (report."target_type" = 'REVIEW' AND review."context_type" = 'LISTING'
      AND listing."id" = review."listing_id" AND listing."id" = review."context_id")
  LEFT JOIN "services" AS service ON report."target_type" = 'SERVICE' AND service."id" = report."target_id"
`;
const listingCity = {
  countryCode: Prisma.sql`listing."country_code"`,
  stateCode: Prisma.sql`listing."state_code"`,
  cityName: Prisma.sql`listing."city_name"`,
};

function reviewAccess(principal: AdminPrincipal): Prisma.Sql {
  return Prisma.sql`
    review."reviewer_user_id" <> ${principal.userId}::uuid
    AND review."reviewed_user_id" <> ${principal.userId}::uuid
    AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", listingCity)}
  `;
}

function reportAccess(principal: AdminPrincipal): Prisma.Sql {
  return Prisma.sql`
    report."reporter_user_id" IS DISTINCT FROM ${principal.userId}::uuid
    AND NOT (report."target_type" = 'USER' AND report."target_id" = ${principal.userId}::uuid)
    AND listing."seller_user_id" IS DISTINCT FROM ${principal.userId}::uuid
    AND review."reviewer_user_id" IS DISTINCT FROM ${principal.userId}::uuid
    AND review."reviewed_user_id" IS DISTINCT FROM ${principal.userId}::uuid
    AND service."provider_user_id" IS DISTINCT FROM ${principal.userId}::uuid
    AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", listingCity)}
  `;
}

@Injectable()
export class PrismaAdminModerationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listReviews(principal: AdminPrincipal, query: AdminReviewQuery): Promise<ReviewRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<ReviewRow[]>(Prisma.sql`
        SELECT review."id", review."reviewer_user_id" AS "reviewerUserId",
          review."reviewed_user_id" AS "reviewedUserId", review."context_type" AS "contextType",
          review."context_id" AS "contextId", review."listing_id" AS "listingId",
          review."service_id" AS "serviceId",
          review."rating", review."review", review."status", review."created_at" AS "createdAt"
        FROM "reviews" AS review ${reviewJoins}
        WHERE ${reviewAccess(principal)}
          ${query.status ? Prisma.sql`AND review."status" = ${query.status}::review_status` : Prisma.empty}
        ORDER BY review."created_at" DESC, review."id" DESC
        LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
      `);
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_REVIEW_LIST_VIEWED",
          entityType: "REVIEW",
          metadata: {
            page: query.page,
            pageSize: query.pageSize,
            status: query.status ?? null,
            reviewIds: rows.slice(0, query.pageSize).map((row) => row.id),
          },
        },
      });
      return rows;
    });
  }

  async listReports(principal: AdminPrincipal, query: AdminReportQuery): Promise<ReportRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<ReportRow[]>(Prisma.sql`
        SELECT report."id", report."reporter_user_id" AS "reporterUserId",
          report."target_type" AS "targetType", report."target_id" AS "targetId",
          report."reason", report."description", report."status", report."created_at" AS "createdAt"
        FROM "reports" AS report ${reportJoins}
        WHERE ${reportAccess(principal)}
          ${query.status ? Prisma.sql`AND report."status" = ${query.status}::report_status` : Prisma.empty}
        ORDER BY report."created_at" DESC, report."id" DESC
        LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
      `);
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_REPORT_LIST_VIEWED",
          entityType: "REPORT",
          metadata: {
            page: query.page,
            pageSize: query.pageSize,
            status: query.status ?? null,
            reportIds: rows.slice(0, query.pageSize).map((row) => row.id),
          },
        },
      });
      return rows;
    });
  }

  async changeReview(
    principal: AdminPrincipal,
    id: string,
    input: AdminReviewStatus,
  ): Promise<AdminReviewStatusResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<AdminReviewStatusResponse[]>(Prisma.sql`
        UPDATE "reviews" AS target
        SET "status" = ${input.status}::review_status, "updated_at" = statement_timestamp()
        WHERE target."id" = ${id}::uuid
          AND ((target."status" = 'PENDING' AND ${input.status}::review_status IN ('APPROVED', 'REJECTED'))
            OR (target."status" = 'APPROVED' AND ${input.status}::review_status = 'HIDDEN')
            OR (target."status" = 'HIDDEN' AND ${input.status}::review_status IN ('APPROVED', 'REJECTED'))
            OR (target."status" = 'REJECTED' AND ${input.status}::review_status = 'APPROVED'))
          AND EXISTS (
            SELECT 1 FROM "reviews" AS review ${reviewJoins}
            WHERE review."id" = target."id" AND ${reviewAccess(principal)}
          )
        RETURNING target."id", target."status"
      `);
      const row = rows[0];
      if (!row) throw new ApplicationError("NOT_FOUND", "Review not found or status change unavailable");
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_REVIEW_STATUS_CHANGED",
          entityType: "REVIEW",
          entityId: id,
          metadata: { status: input.status, reason: input.reason },
        },
      });
      return row;
    });
  }

  async resolveReport(
    principal: AdminPrincipal,
    id: string,
    input: AdminReportResolution,
  ): Promise<AdminReportResolutionResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<AdminReportResolutionResponse[]>(Prisma.sql`
        UPDATE "reports" AS target
        SET "status" = ${input.status}::report_status, "reviewed_by" = ${principal.userId}::uuid,
          "reviewed_at" = statement_timestamp()
        WHERE target."id" = ${id}::uuid AND target."status" IN ('OPEN', 'UNDER_REVIEW')
          AND EXISTS (
            SELECT 1 FROM "reports" AS report ${reportJoins}
            WHERE report."id" = target."id" AND ${reportAccess(principal)}
          )
        RETURNING target."id", target."status"
      `);
      const row = rows[0];
      if (!row) throw new ApplicationError("NOT_FOUND", "Report not found or resolution unavailable");
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_REPORT_RESOLVED",
          entityType: "REPORT",
          entityId: id,
          metadata: { status: input.status, reason: input.reason },
        },
      });
      return row;
    });
  }
}
