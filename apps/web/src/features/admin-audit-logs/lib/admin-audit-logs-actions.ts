"use server";

import { adminAuditLogQuerySchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import { getAdminAuditLogs } from "./server-admin-audit-logs-api";

export async function getAdminAuditLogsAction(input: unknown) {
  return runApiAction(() => getAdminAuditLogs(adminAuditLogQuerySchema.parse(input)));
}
