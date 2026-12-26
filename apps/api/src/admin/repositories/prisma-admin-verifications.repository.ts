import { Injectable } from "@nestjs/common";

import { Prisma, type VerificationType } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

interface QueueRow {
  id: string;
  userId: string;
  userName: string | null;
  username: string | null;
  capabilities: ("OWNER" | "DEALER" | "SERVICE_PROVIDER")[];
  verificationType: VerificationType;
  status: "PENDING" | "UNDER_REVIEW";
  countryCode: string | null;
  stateCode: string | null;
  cityName: string | null;
  submittedAt: Date | null;
  createdAt: Date;
}

interface DecisionRow {
  id: string;
  status: "UNDER_REVIEW" | "REJECTED" | "VERIFIED";
  reviewedAt: Date | null;
}

const verificationCity = {
  countryCode: Prisma.sql`verification."country_code"`,
  stateCode: Prisma.sql`verification."state_code"`,
  cityName: Prisma.sql`verification."city_name"`,
};

@Injectable()
export class PrismaAdminVerificationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listQueue(principal: AdminPrincipal, page: number, pageSize: number): Promise<QueueRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<QueueRow[]>(Prisma.sql`
        SELECT verification."id", verification."user_id" AS "userId",
          profile."full_name" AS "userName", profile."username",
          ARRAY(SELECT role."role"::text FROM "user_roles" AS role
            WHERE role."user_id" = verification."user_id"
              AND role."role" IN ('OWNER', 'DEALER', 'SERVICE_PROVIDER')
            ORDER BY role."role") AS "capabilities",
          verification."verification_type" AS "verificationType", verification."status",
          verification."country_code" AS "countryCode", verification."state_code" AS "stateCode",
          verification."city_name" AS "cityName", verification."submitted_at" AS "submittedAt",
          verification."created_at" AS "createdAt"
        FROM "user_verifications" AS verification
        LEFT JOIN "user_profiles" AS profile ON profile."user_id" = verification."user_id"
        WHERE verification."status" IN ('PENDING', 'UNDER_REVIEW')
          AND verification."user_id" <> ${principal.userId}::uuid
          AND ${adminPermissionPredicate(principal, "SELLER_VERIFICATION", verificationCity)}
        ORDER BY verification."created_at" DESC, verification."id" DESC
        LIMIT ${pageSize + 1} OFFSET ${(page - 1) * pageSize}
      `);
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_VERIFICATION_QUEUE_VIEWED",
          entityType: "USER_VERIFICATION",
          metadata: { page, pageSize, verificationIds: rows.map((row) => row.id) },
        },
      });
      return rows;
    });
  }

  async startReview(principal: AdminPrincipal, id: string): Promise<DecisionRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<DecisionRow[]>(Prisma.sql`
        UPDATE "user_verifications" AS verification
        SET "status" = 'UNDER_REVIEW', "updated_at" = statement_timestamp()
        WHERE verification."id" = ${id}::uuid
          AND verification."status" = 'PENDING'
          AND verification."user_id" <> ${principal.userId}::uuid
          AND ${adminPermissionPredicate(principal, "SELLER_VERIFICATION", verificationCity)}
        RETURNING verification."id", verification."status", verification."reviewed_at" AS "reviewedAt"
      `);
      const result = rows[0];
      if (!result) {
        throw new ApplicationError("NOT_FOUND", "Verification not found or not available for review");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_VERIFICATION_REVIEW_STARTED",
          entityType: "USER_VERIFICATION",
          entityId: result.id,
          metadata: { from: "PENDING", to: "UNDER_REVIEW" },
        },
      });
      return result;
    });
  }

  async reject(principal: AdminPrincipal, id: string, reason: string): Promise<DecisionRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<DecisionRow[]>(Prisma.sql`
        UPDATE "user_verifications" AS verification
        SET "status" = 'REJECTED', "reviewed_by" = ${principal.userId}::uuid,
          "reviewed_at" = statement_timestamp(), "rejection_reason" = ${reason},
          "updated_at" = statement_timestamp()
        WHERE verification."id" = ${id}::uuid
          AND verification."status" = 'UNDER_REVIEW'
          AND verification."user_id" <> ${principal.userId}::uuid
          AND ${adminPermissionPredicate(principal, "SELLER_VERIFICATION", verificationCity)}
        RETURNING verification."id", verification."status", verification."reviewed_at" AS "reviewedAt"
      `);
      const result = rows[0];
      if (!result) {
        throw new ApplicationError("NOT_FOUND", "Verification not found or not available for review");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_VERIFICATION_REJECTED",
          entityType: "USER_VERIFICATION",
          entityId: result.id,
          metadata: { from: "UNDER_REVIEW", to: "REJECTED", reason },
        },
      });
      return result;
    });
  }

  async approve(principal: AdminPrincipal, id: string): Promise<DecisionRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const eligible = await transaction.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT verification."id"
        FROM "user_verifications" AS verification
        JOIN "users" AS subject ON subject."id" = verification."user_id"
        WHERE verification."id" = ${id}::uuid
          AND verification."verification_type" = 'IDENTITY'
          AND verification."status" = 'UNDER_REVIEW'
          AND verification."submitted_at" IS NOT NULL
          AND verification."user_id" <> ${principal.userId}::uuid
          AND subject."status" = 'ACTIVE' AND subject."deleted_at" IS NULL
          AND subject."email_verified_at" IS NOT NULL
          AND subject."phone" IS NOT NULL AND subject."phone_verified_at" IS NOT NULL
          AND ${adminPermissionPredicate(principal, "SELLER_VERIFICATION", verificationCity)}
          AND EXISTS (
            SELECT 1 FROM "verification_documents" AS document
            JOIN "audit_logs" AS access
              ON access."entity_id" = document."id"
              AND access."entity_type" = 'VERIFICATION_DOCUMENT'
              AND access."action" = 'ADMIN_VERIFICATION_DOCUMENT_ACCESS_REQUESTED'
              AND access."actor_user_id" = ${principal.userId}::uuid
              AND access."created_at" >= verification."submitted_at"
            WHERE document."verification_id" = verification."id"
              AND document."superseded_at" IS NULL
              AND document."document_type" IN ('PAN', 'VOTER_ID', 'DRIVING_LICENCE', 'PASSPORT')
          )
        FOR UPDATE OF verification, subject
      `);
      if (!eligible[0]) {
        throw new ApplicationError("NOT_FOUND", "Verification not found or not available for approval");
      }
      const rows = await transaction.$queryRaw<DecisionRow[]>(Prisma.sql`
        UPDATE "user_verifications" AS verification
        SET "status" = 'VERIFIED', "reviewed_by" = ${principal.userId}::uuid,
          "reviewed_at" = statement_timestamp(), "rejection_reason" = NULL,
          "expires_at" = NULL, "updated_at" = statement_timestamp()
        WHERE verification."id" = ${id}::uuid AND verification."status" = 'UNDER_REVIEW'
          AND ${adminPermissionPredicate(principal, "SELLER_VERIFICATION", verificationCity)}
        RETURNING verification."id", verification."status", verification."reviewed_at" AS "reviewedAt"
      `);
      const result = rows[0];
      if (!result) {
        throw new ApplicationError("NOT_FOUND", "Verification not found or not available for approval");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_VERIFICATION_APPROVED",
          entityType: "USER_VERIFICATION",
          entityId: result.id,
          metadata: { from: "UNDER_REVIEW", to: "VERIFIED" },
        },
      });
      return result;
    });
  }
}
