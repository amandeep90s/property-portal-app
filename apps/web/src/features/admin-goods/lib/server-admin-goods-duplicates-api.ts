import "server-only";

import {
  type AdminGoodsDuplicateDecision,
  adminGoodsDuplicateDecisionResponseSchema,
  adminGoodsDuplicateDecisionSchema,
  adminGoodsDuplicateListResponseSchema,
  type AdminGoodsDuplicateQuery,
  adminGoodsDuplicateQuerySchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function listAdminGoodsDuplicates(input: AdminGoodsDuplicateQuery) {
  const query = adminGoodsDuplicateQuerySchema.parse(input);
  const search = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize) });
  return apiClient.request(`admin/goods-duplicates?${search}`, adminGoodsDuplicateListResponseSchema, {
    cache: "no-store",
  });
}

export async function resolveAdminGoodsDuplicate(input: AdminGoodsDuplicateDecision) {
  const body = adminGoodsDuplicateDecisionSchema.parse(input);
  return apiClient.request("admin/goods-duplicates/resolve", adminGoodsDuplicateDecisionResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
}
