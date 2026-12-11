import "server-only";

import {
  goodsCategoryListResponseSchema,
  goodsDraftIdSchema,
  goodsDraftInputSchema,
  goodsDraftListQuerySchema,
  goodsDraftListResponseSchema,
  goodsDraftPatchSchema,
  goodsDraftResponseSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function listGoodsCategories() {
  return apiClient.request("goods/categories", goodsCategoryListResponseSchema);
}

export async function listGoodsDrafts(query: unknown) {
  const { page, pageSize } = goodsDraftListQuerySchema.parse(query);
  return apiClient.request(`goods/drafts?page=${page}&pageSize=${pageSize}`, goodsDraftListResponseSchema);
}

export async function getGoodsDraft(id: unknown) {
  const parsed = goodsDraftIdSchema.parse({ id });
  return apiClient.request(`goods/drafts/${encodeURIComponent(parsed.id)}`, goodsDraftResponseSchema);
}

export async function createGoodsDraft(input: unknown) {
  const parsed = goodsDraftInputSchema.parse(input);
  return apiClient.request("goods/drafts", goodsDraftResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsed),
  });
}

export async function updateGoodsDraft(id: unknown, input: unknown) {
  const parsedId = goodsDraftIdSchema.parse({ id }).id;
  const parsedInput = goodsDraftPatchSchema.parse(input);
  return apiClient.request(`goods/drafts/${encodeURIComponent(parsedId)}`, goodsDraftResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
  });
}

export async function deleteGoodsDraft(id: unknown) {
  const parsed = goodsDraftIdSchema.parse({ id });
  return apiClient.requestNoContent(`goods/drafts/${encodeURIComponent(parsed.id)}`, {
    method: "DELETE",
  });
}
