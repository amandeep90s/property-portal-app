import { Injectable } from "@nestjs/common";

import type { AdminAuditLogQuery } from "@repo/contracts";
import { Prisma } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

export interface AdminAuditLogRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actorUserId: string | null;
  actorEmail: string | null;
  actorName: string | null;
  metadata: unknown;
  createdAt: Date;
}

@Injectable()
export class PrismaAdminAuditLogsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(principal: AdminPrincipal, query: AdminAuditLogQuery): Promise<AdminAuditLogRow[]> {
    const actionFilter = query.action ? Prisma.sql`AND log."action" = ${query.action}` : Prisma.empty;
    const entityTypeFilter = query.entityType ? Prisma.sql`AND log."entity_type" = ${query.entityType}` : Prisma.empty;
    const actorFilter = query.actorUserId
      ? Prisma.sql`AND log."actor_user_id" = ${query.actorUserId}::uuid`
      : Prisma.empty;
    const entityIdFilter = query.entityId ? Prisma.sql`AND log."entity_id" = ${query.entityId}::uuid` : Prisma.empty;

    return this.prisma.client.$queryRaw<AdminAuditLogRow[]>(Prisma.sql`
      SELECT
        log."id",
        log."action",
        log."entity_type" AS "entityType",
        log."entity_id" AS "entityId",
        log."actor_user_id" AS "actorUserId",
        actor."email" AS "actorEmail",
        profile."full_name" AS "actorName",
        log."metadata",
        log."created_at" AS "createdAt"
      FROM "audit_logs" AS log
      LEFT JOIN "users" AS actor ON actor."id" = log."actor_user_id"
      LEFT JOIN "user_profiles" AS profile ON profile."user_id" = log."actor_user_id"
      WHERE ${adminPermissionPredicate(principal, "AUDIT_READ")}
        ${actionFilter}
        ${entityTypeFilter}
        ${actorFilter}
        ${entityIdFilter}
      ORDER BY log."created_at" DESC, log."id" DESC
      LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
    `);
  }
}
