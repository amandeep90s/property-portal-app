"use client";

import type { AdminListingQueueQuery, AdminListingReject } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  approveAdminListingAction,
  getAdminListingImagesAction,
  getAdminListingQueueAction,
  getAdminListingReviewAction,
  rejectAdminListingAction,
  startAdminListingReviewAction,
} from "./admin-listing-actions";

export const adminListingsApi = {
  getQueue: async (query: AdminListingQueueQuery) => unwrapApiAction(await getAdminListingQueueAction(query)),
  getReview: async (id: string) => unwrapApiAction(await getAdminListingReviewAction({ id })),
  getImages: async (id: string) => unwrapApiAction(await getAdminListingImagesAction({ id })),
  startReview: async (id: string) => unwrapApiAction(await startAdminListingReviewAction({ id })),
  approve: async (id: string) => unwrapApiAction(await approveAdminListingAction({ id })),
  reject: async (id: string, input: AdminListingReject) =>
    unwrapApiAction(await rejectAdminListingAction({ id, ...input })),
};
