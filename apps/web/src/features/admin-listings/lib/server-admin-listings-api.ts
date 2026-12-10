import "server-only";

import {
  adminListingDecisionResponseSchema,
  adminListingIdSchema,
  adminListingQueueQuerySchema,
  adminListingQueueResponseSchema,
  adminListingRejectSchema,
  adminListingReviewResponseSchema,
  listingImageListResponseSchema,
  type AdminListingQueueQuery,
  type AdminListingReject,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getAdminListingQueue(query: AdminListingQueueQuery) {
  const parsedQuery = adminListingQueueQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsedQuery.page),
    pageSize: String(parsedQuery.pageSize),
    ...(parsedQuery.status ? { status: parsedQuery.status } : {}),
  });

  return apiClient.request(`admin/listings?${search}`, adminListingQueueResponseSchema, {
    cache: "no-store",
  });
}

export async function getAdminListingReview(id: string) {
  const parsedId = adminListingIdSchema.parse({ id });
  return apiClient.request(`admin/listings/${parsedId.id}`, adminListingReviewResponseSchema, {
    cache: "no-store",
  });
}

export async function getAdminListingImages(id: string) {
  const parsedId = adminListingIdSchema.parse({ id });
  return apiClient.request(`admin/listings/${parsedId.id}/images`, listingImageListResponseSchema, {
    cache: "no-store",
  });
}

export async function startAdminListingReview(id: string) {
  const parsedId = adminListingIdSchema.parse({ id });
  return apiClient.request(`admin/listings/${parsedId.id}/start-review`, adminListingDecisionResponseSchema, {
    method: "POST",
    cache: "no-store",
  });
}

export async function approveAdminListing(id: string) {
  const parsedId = adminListingIdSchema.parse({ id });
  return apiClient.request(`admin/listings/${parsedId.id}/approve`, adminListingDecisionResponseSchema, {
    method: "POST",
    cache: "no-store",
  });
}

export async function rejectAdminListing(id: string, input: AdminListingReject) {
  const parsedId = adminListingIdSchema.parse({ id });
  const parsedInput = adminListingRejectSchema.parse(input);
  return apiClient.request(`admin/listings/${parsedId.id}/reject`, adminListingDecisionResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
    cache: "no-store",
  });
}
