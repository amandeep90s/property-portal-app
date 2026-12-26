"use server";

import {
  savedListingIdSchema,
  savedListingInputSchema,
  savedListingListQuerySchema,
  savedSearchCreateSchema,
  savedSearchIdSchema,
  savedSearchListQuerySchema,
  savedSearchUpdateSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import {
  createSavedSearch,
  deleteSavedSearch,
  getSavedListings,
  getSavedSearches,
  removeSavedListing,
  saveListing,
  updateSavedSearch,
} from "./server-saved-items-api";

export async function getSavedListingsAction(input: unknown) {
  return runApiAction(() => getSavedListings(savedListingListQuerySchema.parse(input)));
}

export async function saveListingAction(input: unknown) {
  return runApiAction(() => saveListing(savedListingInputSchema.parse(input)));
}

export async function removeSavedListingAction(input: unknown) {
  return runApiAction(() => removeSavedListing(savedListingIdSchema.parse(input)));
}

export async function getSavedSearchesAction(input: unknown) {
  return runApiAction(() => getSavedSearches(savedSearchListQuerySchema.parse(input)));
}

export async function createSavedSearchAction(input: unknown) {
  return runApiAction(() => createSavedSearch(savedSearchCreateSchema.parse(input)));
}

export async function updateSavedSearchAction(id: unknown, input: unknown) {
  return runApiAction(() =>
    updateSavedSearch(savedSearchIdSchema.parse({ id }).id, savedSearchUpdateSchema.parse(input)),
  );
}

export async function deleteSavedSearchAction(id: unknown) {
  return runApiAction(() => deleteSavedSearch(savedSearchIdSchema.parse({ id }).id));
}
