import "server-only";

import { goodsDraftIdSchema, goodsEnquiryCreateResponseSchema, goodsEnquiryCreateSchema } from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function createGoodsEnquiry(id: unknown, input: unknown) {
  const parsedId = goodsDraftIdSchema.parse({ id }).id;
  const body = goodsEnquiryCreateSchema.parse(input);
  return apiClient.request(`goods/${encodeURIComponent(parsedId)}/enquiries`, goodsEnquiryCreateResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
}
