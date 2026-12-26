"use server";

import {
  createReviewSchema,
  publicReviewListParamsSchema,
  publicReviewQuerySchema,
  publicServiceReviewListParamsSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import {
  createReview,
  listApprovedListingReviews,
  listApprovedProfileReviews,
  listApprovedServiceReviews,
} from "./server-reviews-api";

export async function createReviewAction(input: unknown) {
  return runApiAction(() => createReview(createReviewSchema.parse(input)));
}

export async function listApprovedListingReviewsAction(listingId: unknown, query: unknown) {
  return runApiAction(() => listApprovedListingReviews(listingId, publicReviewQuerySchema.parse(query)));
}

export async function listApprovedProfileReviewsAction(username: unknown, query: unknown) {
  return runApiAction(() => {
    const parsedUsername = publicReviewListParamsSchema.parse({ username }).username;
    return listApprovedProfileReviews(parsedUsername, publicReviewQuerySchema.parse(query));
  });
}

export async function listApprovedServiceReviewsAction(serviceId: unknown, query: unknown) {
  return runApiAction(() => {
    const parsedServiceId = publicServiceReviewListParamsSchema.parse({ serviceId }).serviceId;
    return listApprovedServiceReviews(parsedServiceId, publicReviewQuerySchema.parse(query));
  });
}
