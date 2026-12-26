import { Injectable } from "@nestjs/common";

import type {
  AdminPhoneVerificationDecisionResponse,
  AdminPhoneVerificationDetailResponse,
  AdminPhoneVerificationListItem,
  AdminPhoneVerificationQuery,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

type AdminPhoneVerificationRow = {
  id: string;
  userId: string;
  userName: string | null;
  userEmail: string | null;
  accountTypes: string[];
  phoneNumber: string;
  phoneNumberNormalized: string;
  provider: "MANUAL" | "FIREBASE" | "WHATSAPP";
  status: "PENDING" | "VERIFIED" | "REJECTED" | "CANCELLED";
  previousStatus: "NOT_SUBMITTED" | "PENDING" | "VERIFIED" | "REJECTED";
  rejectionReason: string | null;
  reviewedByEmail: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

type AdminHistoryRow = {
  id: string;
  phoneNumber: string;
  phoneNumberNormalized: string;
  provider: "MANUAL" | "FIREBASE" | "WHATSAPP";
  status: "PENDING" | "VERIFIED" | "REJECTED" | "CANCELLED";
  rejectionReason: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

function mapAccountTypes(rawTypes: string[]): ("CUSTOMER" | "OWNER" | "DEALER" | "SERVICE_PROVIDER")[] {
  const valid = rawTypes.filter(
    (role): role is "OWNER" | "DEALER" | "SERVICE_PROVIDER" =>
      role === "OWNER" || role === "DEALER" || role === "SERVICE_PROVIDER",
  );
  return valid.length > 0 ? valid : ["CUSTOMER"];
}

function mapListItem(row: AdminPhoneVerificationRow): AdminPhoneVerificationListItem {
  return {
    id: row.id,
    userId: row.userId,
    userName: row.userName,
    userEmail: row.userEmail,
    accountTypes: mapAccountTypes(row.accountTypes),
    phoneNumber: row.phoneNumber,
    phoneNumberNormalized: row.phoneNumberNormalized,
    provider: row.provider,
    status: row.status,
    previousStatus: row.previousStatus,
    rejectionReason: row.rejectionReason,
    reviewedByEmail: row.reviewedByEmail,
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class PrismaAdminPhoneVerificationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    principal: AdminPrincipal,
    { status, q, page, pageSize }: AdminPhoneVerificationQuery,
  ): Promise<AdminPhoneVerificationListItem[]> {
    const statusFilter = status
      ? Prisma.sql`AND req."status" = ${status}::phone_verification_request_status`
      : Prisma.empty;
    const trimmedQuery = q?.trim();
    const searchFilter = trimmedQuery
      ? Prisma.sql`AND (
          req."phone_number_normalized" ILIKE ${`%${trimmedQuery}%`}
          OR req."phone_number" ILIKE ${`%${trimmedQuery}%`}
          OR subject."email" ILIKE ${`%${trimmedQuery}%`}
          OR profile."full_name" ILIKE ${`%${trimmedQuery}%`}
          OR profile."username" ILIKE ${`%${trimmedQuery}%`}
        )`
      : Prisma.empty;

    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<AdminPhoneVerificationRow[]>(Prisma.sql`
        SELECT
          req."id",
          req."user_id" AS "userId",
          COALESCE(profile."full_name", profile."username") AS "userName",
          subject."email" AS "userEmail",
          COALESCE(
            ARRAY(
              SELECT role."role"::text
              FROM "user_roles" AS role
              WHERE role."user_id" = subject."id"
              ORDER BY role."role"
            ),
            ARRAY[]::text[]
          ) AS "accountTypes",
          req."phone_number" AS "phoneNumber",
          req."phone_number_normalized" AS "phoneNumberNormalized",
          req."provider",
          req."status",
          COALESCE(
            (
              SELECT prev."status"::text
              FROM "phone_verification_requests" AS prev
              WHERE prev."user_id" = req."user_id"
                AND prev."status" <> 'CANCELLED'
                AND (
                  prev."created_at" < req."created_at"
                  OR (prev."created_at" = req."created_at" AND prev."id" < req."id")
                )
              ORDER BY prev."created_at" DESC, prev."id" DESC
              LIMIT 1
            ),
            'NOT_SUBMITTED'
          ) AS "previousStatus",
          req."rejection_reason" AS "rejectionReason",
          reviewer."email" AS "reviewedByEmail",
          req."reviewed_at" AS "reviewedAt",
          req."created_at" AS "createdAt",
          req."updated_at" AS "updatedAt"
        FROM "phone_verification_requests" AS req
        JOIN "users" AS subject ON subject."id" = req."user_id"
        LEFT JOIN "user_profiles" AS profile ON profile."user_id" = subject."id"
        LEFT JOIN "users" AS reviewer ON reviewer."id" = req."reviewed_by_id"
        WHERE subject."deleted_at" IS NULL
          AND subject."status" <> 'DELETED'
          AND req."user_id" <> ${principal.userId}::uuid
          AND NOT EXISTS (
            SELECT 1 FROM "user_roles" AS admin_role
            WHERE admin_role."user_id" = subject."id" AND admin_role."role" = 'ADMIN'
          )
          AND ${adminPermissionPredicate(principal, "USER_SUPPORT")}
          ${statusFilter}
          ${searchFilter}
        ORDER BY req."created_at" DESC, req."id" DESC
        LIMIT ${pageSize + 1} OFFSET ${(page - 1) * pageSize}
      `);

      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_PHONE_VERIFICATION_LIST_VIEWED",
          entityType: "PHONE_VERIFICATION_REQUEST",
          metadata: { page, pageSize, status: status ?? null, hasQuery: Boolean(trimmedQuery) },
        },
      });

      return rows.map(mapListItem);
    });
  }

  async getDetail(principal: AdminPrincipal, id: string): Promise<AdminPhoneVerificationDetailResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<AdminPhoneVerificationRow[]>(Prisma.sql`
        SELECT
          req."id",
          req."user_id" AS "userId",
          COALESCE(profile."full_name", profile."username") AS "userName",
          subject."email" AS "userEmail",
          COALESCE(
            ARRAY(
              SELECT role."role"::text
              FROM "user_roles" AS role
              WHERE role."user_id" = subject."id"
              ORDER BY role."role"
            ),
            ARRAY[]::text[]
          ) AS "accountTypes",
          req."phone_number" AS "phoneNumber",
          req."phone_number_normalized" AS "phoneNumberNormalized",
          req."provider",
          req."status",
          COALESCE(
            (
              SELECT prev."status"::text
              FROM "phone_verification_requests" AS prev
              WHERE prev."user_id" = req."user_id"
                AND prev."status" <> 'CANCELLED'
                AND (
                  prev."created_at" < req."created_at"
                  OR (prev."created_at" = req."created_at" AND prev."id" < req."id")
                )
              ORDER BY prev."created_at" DESC, prev."id" DESC
              LIMIT 1
            ),
            'NOT_SUBMITTED'
          ) AS "previousStatus",
          req."rejection_reason" AS "rejectionReason",
          reviewer."email" AS "reviewedByEmail",
          req."reviewed_at" AS "reviewedAt",
          req."created_at" AS "createdAt",
          req."updated_at" AS "updatedAt"
        FROM "phone_verification_requests" AS req
        JOIN "users" AS subject ON subject."id" = req."user_id"
        LEFT JOIN "user_profiles" AS profile ON profile."user_id" = subject."id"
        LEFT JOIN "users" AS reviewer ON reviewer."id" = req."reviewed_by_id"
        WHERE req."id" = ${id}::uuid
          AND subject."deleted_at" IS NULL
          AND subject."status" <> 'DELETED'
          AND req."user_id" <> ${principal.userId}::uuid
          AND NOT EXISTS (
            SELECT 1 FROM "user_roles" AS admin_role
            WHERE admin_role."user_id" = subject."id" AND admin_role."role" = 'ADMIN'
          )
          AND ${adminPermissionPredicate(principal, "USER_SUPPORT")}
      `);

      const item = rows[0];
      if (!item) {
        throw new ApplicationError("NOT_FOUND", "Phone verification request not found");
      }

      const historyRows = await transaction.$queryRaw<AdminHistoryRow[]>(Prisma.sql`
        SELECT
          "id",
          "phone_number" AS "phoneNumber",
          "phone_number_normalized" AS "phoneNumberNormalized",
          "provider",
          "status",
          "rejection_reason" AS "rejectionReason",
          "reviewed_at" AS "reviewedAt",
          "created_at" AS "createdAt",
          "updated_at" AS "updatedAt"
        FROM "phone_verification_requests"
        WHERE "user_id" = ${item.userId}::uuid
        ORDER BY "created_at" DESC, "id" DESC
        LIMIT 25
      `);

      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_PHONE_VERIFICATION_DETAIL_VIEWED",
          entityType: "PHONE_VERIFICATION_REQUEST",
          entityId: id,
          metadata: { userId: item.userId },
        },
      });

      return {
        ...mapListItem(item),
        history: historyRows.map((row) => ({
          id: row.id,
          phoneNumber: row.phoneNumber,
          phoneNumberNormalized: row.phoneNumberNormalized,
          provider: row.provider,
          status: row.status,
          rejectionReason: row.rejectionReason,
          reviewedAt: row.reviewedAt?.toISOString() ?? null,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
        })),
      };
    });
  }

  async approve(principal: AdminPrincipal, id: string): Promise<AdminPhoneVerificationDecisionResponse> {
    try {
      return await this.prisma.client.$transaction(async (transaction) => {
        const rows = await transaction.$queryRaw<
          {
            id: string;
            userId: string;
            phoneNumberNormalized: string;
            provider: "MANUAL" | "FIREBASE" | "WHATSAPP";
            reviewedAt: Date;
          }[]
        >(Prisma.sql`
          UPDATE "phone_verification_requests" AS req
          SET
            "status" = 'VERIFIED',
            "rejection_reason" = NULL,
            "reviewed_by_id" = ${principal.userId}::uuid,
            "reviewed_at" = statement_timestamp(),
            "updated_at" = statement_timestamp()
          WHERE req."id" = ${id}::uuid
            AND req."status" = 'PENDING'
            AND req."user_id" <> ${principal.userId}::uuid
            AND NOT EXISTS (
              SELECT 1 FROM "user_roles" AS admin_role
              WHERE admin_role."user_id" = req."user_id" AND admin_role."role" = 'ADMIN'
            )
            AND ${adminPermissionPredicate(principal, "USER_SUPPORT")}
          RETURNING
            req."id",
            req."user_id" AS "userId",
            req."phone_number_normalized" AS "phoneNumberNormalized",
            req."provider",
            req."reviewed_at" AS "reviewedAt"
        `);

        const approved = rows[0];
        if (!approved) {
          throw new ApplicationError("NOT_FOUND", "Phone verification request not found or not pending");
        }

        await transaction.user.update({
          where: { id: approved.userId },
          data: {
            phone: approved.phoneNumberNormalized,
            phoneNumberNormalized: approved.phoneNumberNormalized,
            phoneVerificationStatus: "VERIFIED",
            phoneVerificationProvider: approved.provider,
            phoneVerifiedAt: approved.reviewedAt,
            phoneVerifiedById: principal.userId,
            phoneVerificationUpdatedAt: approved.reviewedAt,
          },
        });

        await transaction.auditLog.create({
          data: {
            actorUserId: principal.userId,
            action: "ADMIN_PHONE_VERIFICATION_APPROVED",
            entityType: "PHONE_VERIFICATION_REQUEST",
            entityId: approved.id,
            metadata: {
              userId: approved.userId,
              phoneNumberNormalized: approved.phoneNumberNormalized,
              provider: approved.provider,
            },
          },
        });

        return {
          id: approved.id,
          status: "VERIFIED",
          reviewedAt: approved.reviewedAt.toISOString(),
          rejectionReason: null,
        };
      });
    } catch (error: unknown) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
        throw new ApplicationError("CONFLICT", "This mobile number is already verified by another account.");
      }
      throw error;
    }
  }

  async reject(principal: AdminPrincipal, id: string, reason: string): Promise<AdminPhoneVerificationDecisionResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<
        {
          id: string;
          userId: string;
          reviewedAt: Date;
        }[]
      >(Prisma.sql`
        UPDATE "phone_verification_requests" AS req
        SET
          "status" = 'REJECTED',
          "rejection_reason" = ${reason},
          "reviewed_by_id" = ${principal.userId}::uuid,
          "reviewed_at" = statement_timestamp(),
          "updated_at" = statement_timestamp()
        WHERE req."id" = ${id}::uuid
          AND req."status" = 'PENDING'
          AND req."user_id" <> ${principal.userId}::uuid
          AND NOT EXISTS (
            SELECT 1 FROM "user_roles" AS admin_role
            WHERE admin_role."user_id" = req."user_id" AND admin_role."role" = 'ADMIN'
          )
          AND ${adminPermissionPredicate(principal, "USER_SUPPORT")}
        RETURNING
          req."id",
          req."user_id" AS "userId",
          req."reviewed_at" AS "reviewedAt"
      `);

      const rejected = rows[0];
      if (!rejected) {
        throw new ApplicationError("NOT_FOUND", "Phone verification request not found or not pending");
      }

      await transaction.user.update({
        where: { id: rejected.userId },
        data: {
          phone: null,
          phoneVerifiedAt: null,
          phoneVerifiedById: null,
          phoneVerificationStatus: "REJECTED",
          phoneVerificationUpdatedAt: rejected.reviewedAt,
        },
      });

      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_PHONE_VERIFICATION_REJECTED",
          entityType: "PHONE_VERIFICATION_REQUEST",
          entityId: rejected.id,
          metadata: {
            userId: rejected.userId,
            reason,
          },
        },
      });

      return {
        id: rejected.id,
        status: "REJECTED",
        reviewedAt: rejected.reviewedAt.toISOString(),
        rejectionReason: reason,
      };
    });
  }
}
