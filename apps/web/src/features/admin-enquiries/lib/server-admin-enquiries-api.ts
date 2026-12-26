import "server-only";

import { adminEnquiryListResponseSchema, type SellerEnquiryQuery, sellerEnquiryQuerySchema } from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getAdminEnquiries(query: SellerEnquiryQuery) {
  const parsed = sellerEnquiryQuerySchema.parse(query);
  const params = new URLSearchParams({ page: String(parsed.page), pageSize: String(parsed.pageSize) });
  return apiClient.request(`admin/enquiries?${params}`, adminEnquiryListResponseSchema, { cache: "no-store" });
}
