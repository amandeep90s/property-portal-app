import { Injectable } from "@nestjs/common";

import type { AdminUserQuery, AdminUserStatusPatch, AdminUserStatusResponse } from "@repo/contracts";
import { Prisma } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

export interface AdminUserRow {
  id: string;
  email: string | null;
  status: "PENDING" | "ACTIVE" | "SUSPENDED";
  canChangeStatus: boolean;
  username: string | null;
  createdAt: Date;
}

@Injectable()
export class PrismaAdminUsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(principal: AdminPrincipal, { page, pageSize }: AdminUserQuery): Promise<AdminUserRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<AdminUserRow[]>(Prisma.sql`
          SELECT target."id", target."email", target."status", profile."username",
          (target."email_verified_at" IS NOT NULL AND target."status" IN ('ACTIVE', 'SUSPENDED')) AS "canChangeStatus",
          target."created_at" AS "createdAt"
        FROM "users" AS target
        LEFT JOIN "user_profiles" AS profile ON profile."user_id" = target."id"
        WHERE target."deleted_at" IS NULL AND target."status" <> 'DELETED'
          AND NOT EXISTS (
            SELECT 1 FROM "user_roles" AS role
            WHERE role."user_id" = target."id" AND role."role" = 'ADMIN'
          )
          AND ${adminPermissionPredicate(principal, "USER_SUPPORT")}
        ORDER BY target."created_at" DESC, target."id" DESC
        LIMIT ${pageSize + 1} OFFSET ${(page - 1) * pageSize}
      `);
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_USER_LIST_VIEWED",
          entityType: "USER",
          metadata: { page, pageSize },
        },
      });
      return rows;
    });
  }

  async changeStatus(
    principal: AdminPrincipal,
    id: string,
    patch: AdminUserStatusPatch,
  ): Promise<AdminUserStatusResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      const previousStatus = patch.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
      const rows = await transaction.$queryRaw<AdminUserStatusResponse[]>(Prisma.sql`
        UPDATE "users" AS target
        SET "status" = ${patch.status}::user_status,
          "session_version" = target."session_version" + 1,
          "updated_at" = statement_timestamp()
        WHERE target."id" = ${id}::uuid AND target."id" <> ${principal.userId}::uuid
          AND target."status" = ${previousStatus}::user_status
          AND target."deleted_at" IS NULL AND target."email_verified_at" IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM "user_roles" AS role
            WHERE role."user_id" = target."id" AND role."role" = 'ADMIN'
          )
          AND ${adminPermissionPredicate(principal, "USER_SUPPORT")}
        RETURNING target."id", target."status"
      `);
      const row = rows[0];
      if (!row) throw new ApplicationError("NOT_FOUND", "User not found or status change unavailable");
      await transaction.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: patch.status === "SUSPENDED" ? "ADMIN_USER_SUSPENDED" : "ADMIN_USER_REACTIVATED",
          entityType: "USER",
          entityId: id,
          metadata: { from: previousStatus, to: patch.status, reason: patch.reason },
        },
      });
      return row;
    });
  }
}
