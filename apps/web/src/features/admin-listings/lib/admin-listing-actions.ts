"use server";

import { adminListingIdSchema, adminListingQueueQuerySchema, adminListingRejectSchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import {
  approveAdminListing,
  getAdminListingImages,
  getAdminListingQueue,
  getAdminListingReview,
  rejectAdminListing,
  startAdminListingReview,
} from "./server-admin-listings-api";

export async function getAdminListingQueueAction(input: unknown) {
  return runApiAction(() => getAdminListingQueue(adminListingQueueQuerySchema.parse(input)));
}

export async function getAdminListingReviewAction(input: unknown) {
  return runApiAction(() => {
    const parsed = adminListingIdSchema.parse(input);
    return getAdminListingReview(parsed.id);
  });
}

export async function getAdminListingImagesAction(input: unknown) {
  return runApiAction(() => {
    const parsed = adminListingIdSchema.parse(input);
    return getAdminListingImages(parsed.id);
  });
}

export async function startAdminListingReviewAction(input: unknown) {
  return runApiAction(() => {
    const parsed = adminListingIdSchema.parse(input);
    return startAdminListingReview(parsed.id);
  });
}

export async function approveAdminListingAction(input: unknown) {
  return runApiAction(() => {
    const parsed = adminListingIdSchema.parse(input);
    return approveAdminListing(parsed.id);
  });
}

export async function rejectAdminListingAction(input: unknown) {
  return runApiAction(() => {
    const parsed = adminListingIdSchema.extend({ reason: adminListingRejectSchema.shape.reason }).parse(input);
    return rejectAdminListing(parsed.id, { reason: parsed.reason });
  });
}
