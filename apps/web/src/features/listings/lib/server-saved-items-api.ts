import "server-only";

import {
  savedListingIdSchema,
  savedListingInputSchema,
  type SavedListingListQuery,
  savedListingListQuerySchema,
  savedListingListResponseSchema,
  savedListingResponseSchema,
  savedSearchCreateSchema,
  savedSearchIdSchema,
  type SavedSearchListQuery,
  savedSearchListQuerySchema,
  savedSearchListResponseSchema,
  savedSearchResponseSchema,
  savedSearchUpdateSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

import { toQueryString } from "./to-query-string";

export async function getSavedListings(query: SavedListingListQuery) {
  const parsedQuery = savedListingListQuerySchema.parse(query);
  return apiClient.request(`saved-listings?${toQueryString(parsedQuery)}`, savedListingListResponseSchema, {
    cache: "no-store",
  });
}

export async function saveListing(input: unknown) {
  const parsedInput = savedListingInputSchema.parse(input);
  return apiClient.request("saved-listings", savedListingResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
  });
}

export async function removeSavedListing(input: unknown) {
  const { listingId } = savedListingIdSchema.parse(input);
  return apiClient.requestNoContent(`saved-listings/${encodeURIComponent(listingId)}`, {
    method: "DELETE",
  });
}

export async function getSavedSearches(query: SavedSearchListQuery) {
  const parsedQuery = savedSearchListQuerySchema.parse(query);
  return apiClient.request(`saved-searches?${toQueryString(parsedQuery)}`, savedSearchListResponseSchema, {
    cache: "no-store",
  });
}

export async function createSavedSearch(input: unknown) {
  const parsedInput = savedSearchCreateSchema.parse(input);
  return apiClient.request("saved-searches", savedSearchResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
  });
}

export async function updateSavedSearch(id: unknown, input: unknown) {
  const { id: parsedId } = savedSearchIdSchema.parse({ id });
  const parsedInput = savedSearchUpdateSchema.parse(input);
  return apiClient.request(`saved-searches/${encodeURIComponent(parsedId)}`, savedSearchResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
  });
}

export async function deleteSavedSearch(id: unknown) {
  const { id: parsedId } = savedSearchIdSchema.parse({ id });
  return apiClient.requestNoContent(`saved-searches/${encodeURIComponent(parsedId)}`, {
    method: "DELETE",
  });
}
