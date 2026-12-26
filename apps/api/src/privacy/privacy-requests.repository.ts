import { ForbiddenException, Injectable } from "@nestjs/common";

import type {
  AdminPrivacyRequestPatch,
  AdminPrivacyRequestQuery,
  PrivacyRequestCreate,
  PrivacyRequestListQuery,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

export interface PrivacyRequestRow {
  id: string;
  requestType: "ACCESS" | "CORRECTION" | "DELETION" | "CONSENT_WITHDRAWAL" | "GRIEVANCE";
  details: string | null;
  status: "OPEN" | "IN_REVIEW" | "COMPLETED" | "REJECTED";
  statusReason: string | null;
  createdAt: Date;
  resolvedAt: Date | null;
}

export interface AdminPrivacyRequestRow extends PrivacyRequestRow {
  userId: string | null;
}

export interface AdminPrivacyRequestStatusRow {
  id: string;
  status: "IN_REVIEW" | "COMPLETED" | "REJECTED";
  statusReason: string | null;
  resolvedAt: Date | null;
}

@Injectable()
export class PrivacyRequestsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(userId: string, input: PrivacyRequestCreate): Promise<PrivacyRequestRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const request = await transaction.privacyRequest.create({
        data: { userId, requestType: input.requestType, details: input.details || null },
        select: {
          id: true,
          requestType: true,
          details: true,
          status: true,
          statusReason: true,
          createdAt: true,
          resolvedAt: true,
        },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "PRIVACY_REQUEST_SUBMITTED",
          entityType: "PRIVACY_REQUEST",
          entityId: request.id,
          metadata: { requestType: request.requestType },
        },
      });
      return request;
    });
  }

  listMine(userId: string, query: PrivacyRequestListQuery): Promise<PrivacyRequestRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.privacyRequest.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize + 1,
        select: {
          id: true,
          requestType: true,
          details: true,
          status: true,
          statusReason: true,
          createdAt: true,
          resolvedAt: true,
        },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "PRIVACY_REQUEST_LIST_VIEWED",
          entityType: "PRIVACY_REQUEST",
          metadata: { page: query.page, pageSize: query.pageSize },
        },
      });
      return rows;
    });
  }

  async listAdmin(principal: AdminPrincipal, query: AdminPrivacyRequestQuery): Promise<AdminPrivacyRequestRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.requireGlobalUserSupport(transaction, principal);
      const rows = await transaction.$queryRaw<AdminPrivacyRequestRow[]>(Prisma.sql`
        SELECT target."id", target."user_id" AS "userId", target."request_type" AS "requestType",
          target."details", target."status_reason" AS "statusReason",
          target."status", target."created_at" AS "createdAt", target."resolved_at" AS "resolvedAt"
        FROM "privacy_requests" AS target
        WHERE ${adminPermissionPredicate(principal, "USER_SUPPORT")}
          ${query.status ? Prisma.sql`AND target."status" = ${query.status}::privacy_request_status` : Prisma.empty}
        ORDER BY target."created_at" DESC, target."id" DESC
        LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
      `);
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_PRIVACY_REQUEST_LIST_VIEWED",
          entityType: "PRIVACY_REQUEST",
          metadata: {
            page: query.page,
            pageSize: query.pageSize,
            status: query.status ?? null,
            requestIds: rows.slice(0, query.pageSize).map((row) => row.id),
          },
        },
      });
      return rows;
    });
  }

  async changeStatus(
    principal: AdminPrincipal,
    id: string,
    input: AdminPrivacyRequestPatch,
  ): Promise<AdminPrivacyRequestStatusRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.requireGlobalUserSupport(transaction, principal);
      const rows = await transaction.$queryRaw<AdminPrivacyRequestStatusRow[]>(Prisma.sql`
        UPDATE "privacy_requests" AS target
        SET "status" = ${input.status}::privacy_request_status,
          "status_reason" = ${input.reason},
          "resolved_at" = CASE
            WHEN ${input.status}::privacy_request_status IN ('COMPLETED', 'REJECTED')
              THEN statement_timestamp()
            ELSE NULL
          END
        WHERE target."id" = ${id}::uuid
          AND ((target."status" = 'OPEN' AND ${input.status}::privacy_request_status
              IN ('IN_REVIEW', 'COMPLETED', 'REJECTED'))
            OR (target."status" = 'IN_REVIEW' AND ${input.status}::privacy_request_status
              IN ('COMPLETED', 'REJECTED')))
          AND ${adminPermissionPredicate(principal, "USER_SUPPORT")}
        RETURNING target."id", target."status", target."status_reason" AS "statusReason",
          target."resolved_at" AS "resolvedAt"
      `);
      const row = rows[0];
      if (!row) {
        throw new ApplicationError("NOT_FOUND", "Privacy request not found or status change unavailable");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_PRIVACY_REQUEST_STATUS_CHANGED",
          entityType: "PRIVACY_REQUEST",
          entityId: id,
          metadata: { status: input.status, reason: input.reason },
        },
      });
      return row;
    });
  }

  private async requireGlobalUserSupport(
    transaction: Prisma.TransactionClient,
    principal: AdminPrincipal,
  ): Promise<void> {
    const [access] = await transaction.$queryRaw<{ authorized: boolean }[]>(Prisma.sql`
      SELECT ${adminPermissionPredicate(principal, "USER_SUPPORT")} AS "authorized"
    `);
    if (!access?.authorized) {
      throw new ForbiddenException("Global USER_SUPPORT permission is required");
    }
  }
}
