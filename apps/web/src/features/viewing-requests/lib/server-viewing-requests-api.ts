import "server-only";

import {
  viewingRequestCreateSchema,
  viewingRequestIdSchema,
  viewingRequestListQuerySchema,
  viewingRequestListResponseSchema,
  viewingRequestResponseSchema,
  viewingRequestCustomerStatusInputSchema,
  viewingRequestCustomerStatusResponseSchema,
  viewingRequestStatusInputSchema,
  viewingRequestStatusResponseSchema,
  type ViewingRequestListQuery,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

function toSearchParams(query: ViewingRequestListQuery) {
  const search = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  if (query.status) search.set("status", query.status);
  return search.toString();
}

export async function createViewingRequest(listingId: unknown, input: unknown) {
  const parsedListingId = viewingRequestIdSchema.parse({ id: listingId }).id;
  const parsedInput = viewingRequestCreateSchema.parse(input);
  return apiClient.request(
    `listings/${encodeURIComponent(parsedListingId)}/viewing-requests`,
    viewingRequestResponseSchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsedInput),
    },
  );
}

export async function getMyViewingRequests(query: ViewingRequestListQuery) {
  const parsedQuery = viewingRequestListQuerySchema.parse(query);
  return apiClient.request(`viewing-requests/me?${toSearchParams(parsedQuery)}`, viewingRequestListResponseSchema, {
    cache: "no-store",
  });
}

export async function getSellerViewingRequests(query: ViewingRequestListQuery) {
  const parsedQuery = viewingRequestListQuerySchema.parse(query);
  return apiClient.request(`seller/viewing-requests?${toSearchParams(parsedQuery)}`, viewingRequestListResponseSchema, {
    cache: "no-store",
  });
}

export async function updateSellerViewingRequestStatus(id: unknown, input: unknown) {
  const parsedId = viewingRequestIdSchema.parse({ id }).id;
  const parsedInput = viewingRequestStatusInputSchema.parse(input);
  return apiClient.request(
    `seller/viewing-requests/${encodeURIComponent(parsedId)}`,
    viewingRequestStatusResponseSchema,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsedInput),
    },
  );
}

export async function updateCustomerViewingRequestStatus(id: unknown, input: unknown) {
  const parsedId = viewingRequestIdSchema.parse({ id }).id;
  const parsedInput = viewingRequestCustomerStatusInputSchema.parse(input);
  return apiClient.request(
    `viewing-requests/${encodeURIComponent(parsedId)}/status`,
    viewingRequestCustomerStatusResponseSchema,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsedInput),
    },
  );
}
