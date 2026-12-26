import { Injectable } from "@nestjs/common";

import { type AdminPermission, Prisma } from "@repo/db";
import {
  adminPermissionPredicate,
  type AdminPrincipal,
  validAdminSession,
  validGrantScope,
} from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

export interface AdminDashboardRow {
  verificationPending: bigint | null;
  verificationUnderReview: bigint | null;
  listingPendingReview: bigint | null;
  listingPublished: bigint | null;
  listingActiveInventory: bigint | null;
  userTotal: bigint | null;
  checkedSellerTotal: bigint | null;
  enquiryTotal: bigint | null;
  enquiryValid: bigint | null;
  enquirySpam: bigint | null;
  enquiryContactRevealed: bigint | null;
}

function hasPermission(principal: AdminPrincipal, permission: AdminPermission): Prisma.Sql {
  return Prisma.sql`EXISTS (
    SELECT 1 FROM "admin_access_scopes" AS grant_scope
    WHERE grant_scope."user_id" = ${principal.userId}::uuid
      AND grant_scope."permission" = ${permission}::admin_permission
      AND (grant_scope."expires_at" IS NULL OR grant_scope."expires_at" > statement_timestamp())
      AND ${validGrantScope()}
  )`;
}

const verificationCity = {
  countryCode: Prisma.sql`verification."country_code"`,
  stateCode: Prisma.sql`verification."state_code"`,
  cityName: Prisma.sql`verification."city_name"`,
};
const listingCity = {
  countryCode: Prisma.sql`listing."country_code"`,
  stateCode: Prisma.sql`listing."state_code"`,
  cityName: Prisma.sql`listing."city_name"`,
};

@Injectable()
export class PrismaAdminDashboardRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(principal: AdminPrincipal): Promise<AdminDashboardRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<AdminDashboardRow[]>(Prisma.sql`
        SELECT
          CASE WHEN ${hasPermission(principal, "SELLER_VERIFICATION")}
            THEN verification_counts.pending ELSE NULL END AS "verificationPending",
          CASE WHEN ${hasPermission(principal, "SELLER_VERIFICATION")}
            THEN verification_counts.under_review ELSE NULL END AS "verificationUnderReview",
          CASE WHEN ${hasPermission(principal, "LISTING_MODERATION")}
            THEN listing_counts.pending_review ELSE NULL END AS "listingPendingReview",
          CASE WHEN ${hasPermission(principal, "LISTING_MODERATION")}
            THEN listing_counts.published ELSE NULL END AS "listingPublished",
          CASE WHEN ${hasPermission(principal, "LISTING_MODERATION")}
            THEN listing_counts.active_inventory ELSE NULL END AS "listingActiveInventory",
          CASE WHEN ${adminPermissionPredicate(principal, "USER_SUPPORT")}
            THEN user_counts.total ELSE NULL END AS "userTotal",
          CASE WHEN ${hasPermission(principal, "SELLER_VERIFICATION")}
            AND ${hasPermission(principal, "LISTING_MODERATION")}
            THEN checked_seller_counts.total ELSE NULL END AS "checkedSellerTotal",
          CASE WHEN ${hasPermission(principal, "LISTING_MODERATION")}
            THEN enquiry_counts.total ELSE NULL END AS "enquiryTotal",
          CASE WHEN ${hasPermission(principal, "LISTING_MODERATION")}
            THEN enquiry_counts.valid ELSE NULL END AS "enquiryValid",
          CASE WHEN ${hasPermission(principal, "LISTING_MODERATION")}
            THEN enquiry_counts.spam ELSE NULL END AS "enquirySpam",
          CASE WHEN ${hasPermission(principal, "LISTING_MODERATION")}
            THEN enquiry_counts.contact_revealed ELSE NULL END AS "enquiryContactRevealed"
        FROM LATERAL (
          SELECT count(*) FILTER (WHERE verification."status" = 'PENDING') AS pending,
            count(*) FILTER (WHERE verification."status" = 'UNDER_REVIEW') AS under_review
          FROM "user_verifications" AS verification
          WHERE verification."status" IN ('PENDING', 'UNDER_REVIEW')
            AND verification."user_id" <> ${principal.userId}::uuid
            AND ${adminPermissionPredicate(principal, "SELLER_VERIFICATION", verificationCity)}
        ) AS verification_counts
        CROSS JOIN LATERAL (
          SELECT count(*) FILTER (WHERE listing."status" = 'PENDING_REVIEW') AS pending_review,
            count(*) FILTER (WHERE listing."status" = 'PUBLISHED') AS published,
            count(*) FILTER (WHERE listing."status" = 'PUBLISHED'
              AND (listing."expires_at" IS NULL OR listing."expires_at" > statement_timestamp())
              AND EXISTS (
                SELECT 1 FROM "users" AS seller
                WHERE seller."id" = listing."seller_user_id"
                  AND seller."status" = 'ACTIVE' AND seller."deleted_at" IS NULL
              )) AS active_inventory
          FROM "listings" AS listing
          WHERE listing."status" IN ('PENDING_REVIEW', 'PUBLISHED')
            AND listing."deleted_at" IS NULL
            AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", listingCity)}
        ) AS listing_counts
        CROSS JOIN LATERAL (
          SELECT count(*) AS total
          FROM "users" AS target
          WHERE target."deleted_at" IS NULL AND target."status" <> 'DELETED'
            AND NOT EXISTS (
              SELECT 1 FROM "user_roles" AS role
              WHERE role."user_id" = target."id" AND role."role" = 'ADMIN'
            )
            AND ${adminPermissionPredicate(principal, "USER_SUPPORT")}
        ) AS user_counts
        CROSS JOIN LATERAL (
          SELECT count(*) AS total
          FROM "users" AS seller
          WHERE seller."status" = 'ACTIVE'
            AND seller."deleted_at" IS NULL
            AND seller."phone_verified_at" IS NOT NULL
            AND EXISTS (
              SELECT 1 FROM "user_roles" AS role
              WHERE role."user_id" = seller."id" AND role."role" IN ('OWNER', 'DEALER')
            )
            AND EXISTS (
              SELECT 1 FROM "user_verifications" AS verification
              WHERE verification."user_id" = seller."id"
                AND verification."verification_type" = 'IDENTITY'
                AND verification."status" = 'VERIFIED'
                AND (verification."expires_at" IS NULL
                  OR verification."expires_at" > statement_timestamp())
                AND ${adminPermissionPredicate(principal, "SELLER_VERIFICATION", verificationCity)}
            )
            AND EXISTS (
              SELECT 1 FROM "listings" AS listing
              WHERE listing."seller_user_id" = seller."id"
                AND listing."status" = 'PUBLISHED'
                AND listing."deleted_at" IS NULL
                AND (listing."expires_at" IS NULL OR listing."expires_at" > statement_timestamp())
                AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", listingCity)}
            )
        ) AS checked_seller_counts
        CROSS JOIN LATERAL (
          SELECT count(*) AS total,
            count(*) FILTER (WHERE enquiry."seller_response_status" <> 'SPAM') AS valid,
            count(*) FILTER (WHERE enquiry."seller_response_status" = 'SPAM') AS spam,
            count(*) FILTER (WHERE enquiry."contact_revealed_at" IS NOT NULL) AS contact_revealed
          FROM "enquiries" AS enquiry
          JOIN "listings" AS listing ON listing."id" = enquiry."listing_id"
          WHERE ${adminPermissionPredicate(principal, "LISTING_MODERATION", listingCity)}
        ) AS enquiry_counts
        WHERE ${validAdminSession(principal)}
      `);
      const row = rows[0];
      if (!row) throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_DASHBOARD_VIEWED",
          entityType: "ADMIN_DASHBOARD",
        },
      });
      return row;
    });
  }
}
