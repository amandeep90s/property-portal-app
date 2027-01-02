import { Injectable } from "@nestjs/common";

import type { AdminAuditLogListResponse, AdminAuditLogQuery } from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import { PrismaAdminAuditLogsRepository } from "@/admin/repositories/prisma-admin-audit-logs.repository.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";

function toMetadataRecord(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

@Injectable()
export class AdminAuditLogsService {
  constructor(private readonly repository: PrismaAdminAuditLogsRepository) {}

  async list(principal: AuthPrincipal, query: AdminAuditLogQuery): Promise<AdminAuditLogListResponse> {
    const admin = requireAdminPrincipal(principal);
    const rows = await this.repository.list(admin, query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        id: row.id,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId,
        actor: row.actorUserId
          ? {
              id: row.actorUserId,
              email: row.actorEmail,
              fullName: row.actorName,
            }
          : null,
        metadata: toMetadataRecord(row.metadata),
        createdAt: row.createdAt.toISOString(),
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }
}
