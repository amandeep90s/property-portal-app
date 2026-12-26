"use server";

import {
  viewingRequestCreateSchema,
  viewingRequestCustomerStatusInputSchema,
  viewingRequestIdSchema,
  viewingRequestListQuerySchema,
  viewingRequestStatusInputSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import {
  createViewingRequest,
  getMyViewingRequests,
  getSellerViewingRequests,
  updateCustomerViewingRequestStatus,
  updateSellerViewingRequestStatus,
} from "./server-viewing-requests-api";

export async function createViewingRequestAction(listingId: unknown, input: unknown) {
  return runApiAction(() => {
    const parsedListingId = viewingRequestIdSchema.parse({ id: listingId }).id;
    return createViewingRequest(parsedListingId, viewingRequestCreateSchema.parse(input));
  });
}

export async function getMyViewingRequestsAction(input: unknown) {
  return runApiAction(() => getMyViewingRequests(viewingRequestListQuerySchema.parse(input)));
}

export async function getSellerViewingRequestsAction(input: unknown) {
  return runApiAction(() => getSellerViewingRequests(viewingRequestListQuerySchema.parse(input)));
}

export async function updateSellerViewingRequestStatusAction(id: unknown, input: unknown) {
  return runApiAction(() => {
    const parsedId = viewingRequestIdSchema.parse({ id }).id;
    const parsedInput = viewingRequestStatusInputSchema.parse(input);
    return updateSellerViewingRequestStatus(parsedId, parsedInput);
  });
}

export async function updateCustomerViewingRequestStatusAction(id: unknown, input: unknown) {
  return runApiAction(() => {
    const parsedId = viewingRequestIdSchema.parse({ id }).id;
    const parsedInput = viewingRequestCustomerStatusInputSchema.parse(input);
    return updateCustomerViewingRequestStatus(parsedId, parsedInput);
  });
}
