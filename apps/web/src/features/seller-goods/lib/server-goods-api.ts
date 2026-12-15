import "server-only";

import {
  goodsCategoryListResponseSchema,
  goodsDraftIdSchema,
  goodsDraftInputSchema,
  goodsDraftListQuerySchema,
  goodsDraftListResponseSchema,
  goodsDraftPatchSchema,
  goodsDraftResponseSchema,
  goodsSubmitResponseSchema,
  sellerGoodsReviewListResponseSchema,
  sellerGoodsReviewQuerySchema,
  sellerGoodsReturnToDraftResponseSchema,
  sellerGoodsLifecycleActionSchema,
  sellerGoodsLifecycleListResponseSchema,
  sellerGoodsLifecycleQuerySchema,
  sellerGoodsLifecycleResponseSchema,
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

export async function submitGoodsDraft(id: unknown) {
  const parsed = goodsDraftIdSchema.parse({ id });
  return apiClient.request(`goods/drafts/${encodeURIComponent(parsed.id)}/submit`, goodsSubmitResponseSchema, {
    method: "POST",
  });
}

export async function listSellerGoodsReviews(query: unknown) {
  const { page, pageSize } = sellerGoodsReviewQuerySchema.parse(query);
  return apiClient.request(
    `seller/goods/reviews?page=${page}&pageSize=${pageSize}`,
    sellerGoodsReviewListResponseSchema,
    {
      cache: "no-store",
    },
  );
}

export async function returnRejectedGoodsToDraft(id: unknown) {
  const parsed = goodsDraftIdSchema.parse({ id });
  return apiClient.request(
    `seller/goods/reviews/${encodeURIComponent(parsed.id)}/return-to-draft`,
    sellerGoodsReturnToDraftResponseSchema,
    { method: "POST", cache: "no-store" },
  );
}

export async function listSellerGoodsListings(query: unknown) {
  const { page, pageSize } = sellerGoodsLifecycleQuerySchema.parse(query);
  return apiClient.request(
    `seller/goods/listings?page=${page}&pageSize=${pageSize}`,
    sellerGoodsLifecycleListResponseSchema,
    {
      cache: "no-store",
    },
  );
}

export async function changeSellerGoodsLifecycle(id: unknown, input: unknown) {
  const parsed = goodsDraftIdSchema.parse({ id });
  const body = sellerGoodsLifecycleActionSchema.parse(input);
  return apiClient.request(
    `seller/goods/listings/${encodeURIComponent(parsed.id)}/lifecycle`,
    sellerGoodsLifecycleResponseSchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    },
  );
}
