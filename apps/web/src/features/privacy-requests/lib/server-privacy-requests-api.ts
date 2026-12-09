import "server-only";

import {
  privacyRequestCreateSchema,
  privacyRequestListQuerySchema,
  privacyRequestListResponseSchema,
  privacyRequestResponseSchema,
  type PrivacyRequestListQuery,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function createPrivacyRequest(input: unknown) {
  const parsedInput = privacyRequestCreateSchema.parse(input);
  return apiClient.request("privacy-requests", privacyRequestResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
    cache: "no-store",
  });
}

export async function getMyPrivacyRequests(query: PrivacyRequestListQuery) {
  const parsedQuery = privacyRequestListQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsedQuery.page),
    pageSize: String(parsedQuery.pageSize),
  });
  return apiClient.request(`privacy-requests/me?${search}`, privacyRequestListResponseSchema, {
    cache: "no-store",
  });
}
