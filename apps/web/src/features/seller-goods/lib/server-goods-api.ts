import "server-only";

import {
  goodsCategoryListResponseSchema,
  goodsDraftIdSchema,
  goodsDraftInputSchema,
  goodsDraftListQuerySchema,
  goodsDraftListResponseSchema,
  goodsDraftPatchSchema,
  goodsDraftResponseSchema,
  goodsImageListResponseSchema,
  goodsImageParamsSchema,
  goodsImageUploadResponseSchema,
  goodsSubmitResponseSchema,
  sellerGoodsLifecycleActionSchema,
  sellerGoodsLifecycleListResponseSchema,
  sellerGoodsLifecycleQuerySchema,
  sellerGoodsLifecycleResponseSchema,
  sellerGoodsReturnToDraftResponseSchema,
  sellerGoodsReviewListResponseSchema,
  sellerGoodsReviewQuerySchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

function queryString(query: Record<string, string | number | undefined>) {
  return new URLSearchParams(
    Object.entries(query).flatMap(([key, value]) => (value === undefined ? [] : [[key, String(value)]])),
  ).toString();
}

export async function listGoodsCategories() {
  return apiClient.request("goods/categories", goodsCategoryListResponseSchema);
}

export async function listGoodsDrafts(query: unknown) {
  const parsed = goodsDraftListQuerySchema.parse(query);
  return apiClient.request(`goods/drafts?${queryString(parsed)}`, goodsDraftListResponseSchema);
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

export async function getGoodsDraftImages(id: unknown) {
  const parsed = goodsDraftIdSchema.parse({ id });
  return apiClient.request(`goods/drafts/${encodeURIComponent(parsed.id)}/images`, goodsImageListResponseSchema, {
    cache: "no-store",
  });
}

export async function uploadGoodsDraftImage(id: unknown, formData: FormData) {
  const parsed = goodsDraftIdSchema.parse({ id });
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024)
    throw new Error("Choose an image no larger than 5 MiB.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Only JPEG, PNG, and WebP images are supported.");
  const upload = new FormData();
  upload.set("file", file);
  return apiClient.request(`goods/drafts/${encodeURIComponent(parsed.id)}/images`, goodsImageUploadResponseSchema, {
    method: "POST",
    body: upload,
  });
}

export async function deleteGoodsDraftImage(id: unknown, imageId: unknown) {
  const parsed = goodsImageParamsSchema.parse({ id, imageId });
  return apiClient.requestNoContent(
    `goods/drafts/${encodeURIComponent(parsed.id)}/images/${encodeURIComponent(parsed.imageId)}`,
    { method: "DELETE" },
  );
}

export async function selectGoodsDraftCover(id: unknown, imageId: unknown) {
  const parsed = goodsImageParamsSchema.parse({ id, imageId });
  return apiClient.requestNoContent(
    `goods/drafts/${encodeURIComponent(parsed.id)}/images/${encodeURIComponent(parsed.imageId)}/cover`,
    { method: "POST" },
  );
}

export async function submitGoodsDraft(id: unknown) {
  const parsed = goodsDraftIdSchema.parse({ id });
  return apiClient.request(`goods/drafts/${encodeURIComponent(parsed.id)}/submit`, goodsSubmitResponseSchema, {
    method: "POST",
  });
}

export async function listSellerGoodsReviews(query: unknown) {
  const parsed = sellerGoodsReviewQuerySchema.parse(query);
  return apiClient.request(`seller/goods/reviews?${queryString(parsed)}`, sellerGoodsReviewListResponseSchema, {
    cache: "no-store",
  });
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
  const parsed = sellerGoodsLifecycleQuerySchema.parse(query);
  return apiClient.request(`seller/goods/listings?${queryString(parsed)}`, sellerGoodsLifecycleListResponseSchema, {
    cache: "no-store",
  });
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
