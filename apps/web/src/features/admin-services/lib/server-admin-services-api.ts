import "server-only";

import {
  adminServiceDecisionResponseSchema,
  adminServiceDecisionSchema,
  adminServiceListResponseSchema,
  adminServicesQuerySchema,
  serviceIdSchema,
  type AdminServiceDecision,
  type AdminServicesQuery,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getAdminServices(query: AdminServicesQuery) {
  const parsed = adminServicesQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsed.page),
    pageSize: String(parsed.pageSize),
  });
  return apiClient.request(`admin/services?${search}`, adminServiceListResponseSchema, {
    cache: "no-store",
  });
}

export async function decideAdminService(id: string, decision: AdminServiceDecision) {
  const parsedId = serviceIdSchema.parse({ id }).id;
  const parsedDecision = adminServiceDecisionSchema.parse(decision);
  return apiClient.request(
    `admin/services/${encodeURIComponent(parsedId)}/decision`,
    adminServiceDecisionResponseSchema,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsedDecision),
      cache: "no-store",
    },
  );
}
