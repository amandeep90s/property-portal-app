import "server-only";

import {
  sellerEnquiryIdSchema,
  sellerGoodsEnquiryListResponseSchema,
  sellerGoodsEnquiryQuerySchema,
  sellerGoodsEnquiryStatusInputSchema,
  sellerGoodsEnquiryStatusResponseSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function listGoodsEnquiries(input: unknown) {
  const query = sellerGoodsEnquiryQuerySchema.parse(input);
  const search = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize) });
  return apiClient.request(`seller/goods-enquiries?${search}`, sellerGoodsEnquiryListResponseSchema, {
    cache: "no-store",
  });
}

export async function updateGoodsEnquiryStatus(id: unknown, input: unknown) {
  const parsedId = sellerEnquiryIdSchema.parse({ id }).id;
  const body = sellerGoodsEnquiryStatusInputSchema.parse(input);
  return apiClient.request(
    `seller/goods-enquiries/${encodeURIComponent(parsedId)}/status`,
    sellerGoodsEnquiryStatusResponseSchema,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    },
  );
}
