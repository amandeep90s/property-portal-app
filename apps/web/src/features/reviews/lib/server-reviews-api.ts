import "server-only";

import {
  createReviewSchema,
  publicListingReviewListParamsSchema,
  publicListingReviewListResponseSchema,
  publicReviewListParamsSchema,
  publicReviewListResponseSchema,
  publicServiceReviewListParamsSchema,
  publicServiceReviewListResponseSchema,
  publicReviewQuerySchema,
  reviewCreateResponseSchema,
  type PublicReviewQuery,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function createReview(input: unknown) {
  const parsedInput = createReviewSchema.parse(input);
  return apiClient.request("reviews", reviewCreateResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
  });
}

export async function listApprovedListingReviews(listingId: unknown, query: PublicReviewQuery) {
  const parsedListingId = publicListingReviewListParamsSchema.parse({ listingId }).listingId;
  const parsedQuery = publicReviewQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsedQuery.page),
    pageSize: String(parsedQuery.pageSize),
  });
  return apiClient.request(
    `listings/${encodeURIComponent(parsedListingId)}/reviews?${search}`,
    publicListingReviewListResponseSchema,
    { cache: "no-store" },
  );
}

export async function listApprovedProfileReviews(username: unknown, query: PublicReviewQuery) {
  const parsedUsername = publicReviewListParamsSchema.parse({ username }).username;
  const parsedQuery = publicReviewQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsedQuery.page),
    pageSize: String(parsedQuery.pageSize),
  });
  return apiClient.request(
    `profiles/${encodeURIComponent(parsedUsername)}/reviews?${search}`,
    publicReviewListResponseSchema,
    { cache: "no-store" },
  );
}

export async function listApprovedServiceReviews(serviceId: unknown, query: PublicReviewQuery) {
  const parsedServiceId = publicServiceReviewListParamsSchema.parse({ serviceId }).serviceId;
  const parsedQuery = publicReviewQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsedQuery.page),
    pageSize: String(parsedQuery.pageSize),
  });
  return apiClient.request(
    `services/${encodeURIComponent(parsedServiceId)}/reviews?${search}`,
    publicServiceReviewListResponseSchema,
    { cache: "no-store" },
  );
}
