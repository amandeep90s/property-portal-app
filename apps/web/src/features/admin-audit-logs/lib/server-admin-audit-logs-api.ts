import "server-only";

import { adminAuditLogListResponseSchema, type AdminAuditLogQuery, adminAuditLogQuerySchema } from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getAdminAuditLogs(query: AdminAuditLogQuery) {
  const parsed = adminAuditLogQuerySchema.parse(query);
  const params = new URLSearchParams({
    page: String(parsed.page),
    pageSize: String(parsed.pageSize),
  });
  if (parsed.action) params.set("action", parsed.action);
  if (parsed.entityType) params.set("entityType", parsed.entityType);
  if (parsed.actorUserId) params.set("actorUserId", parsed.actorUserId);
  if (parsed.entityId) params.set("entityId", parsed.entityId);
  return apiClient.request(`admin/audit-logs?${params}`, adminAuditLogListResponseSchema, { cache: "no-store" });
}
