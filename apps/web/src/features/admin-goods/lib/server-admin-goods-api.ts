import "server-only";

import {
  type AdminGoodsDecision,
  adminGoodsDecisionResponseSchema,
  adminGoodsDecisionSchema,
  type AdminGoodsQuery,
  adminGoodsQuerySchema,
  adminGoodsQueueResponseSchema,
  goodsDraftIdSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getAdminGoods(query: AdminGoodsQuery) {
  const parsed = adminGoodsQuerySchema.parse(query);
  const search = new URLSearchParams({ page: String(parsed.page), pageSize: String(parsed.pageSize) });
  return apiClient.request(`admin/goods?${search}`, adminGoodsQueueResponseSchema, { cache: "no-store" });
}

export async function decideAdminGoods(id: string, decision: AdminGoodsDecision) {
  const parsedId = goodsDraftIdSchema.parse({ id }).id;
  const parsedDecision = adminGoodsDecisionSchema.parse(decision);
  return apiClient.request(`admin/goods/${encodeURIComponent(parsedId)}/decision`, adminGoodsDecisionResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedDecision),
    cache: "no-store",
  });
}
