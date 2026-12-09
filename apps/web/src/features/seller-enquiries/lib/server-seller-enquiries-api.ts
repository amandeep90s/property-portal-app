import "server-only";

import {
  sellerEnquiryIdSchema,
  sellerEnquiryListResponseSchema,
  sellerEnquiryQuerySchema,
  sellerEnquiryStatusInputSchema,
  sellerEnquiryStatusResponseSchema,
  type SellerEnquiryQuery,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getSellerEnquiries(query: SellerEnquiryQuery) {
  const parsedQuery = sellerEnquiryQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsedQuery.page),
    pageSize: String(parsedQuery.pageSize),
  });
  return apiClient.request(`seller/enquiries?${search.toString()}`, sellerEnquiryListResponseSchema, {
    cache: "no-store",
  });
}

export async function updateSellerEnquiryStatus(id: unknown, input: unknown) {
  const parsedId = sellerEnquiryIdSchema.parse({ id }).id;
  const parsedInput = sellerEnquiryStatusInputSchema.parse(input);
  return apiClient.request(
    `seller/enquiries/${encodeURIComponent(parsedId)}/status`,
    sellerEnquiryStatusResponseSchema,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsedInput),
    },
  );
}
