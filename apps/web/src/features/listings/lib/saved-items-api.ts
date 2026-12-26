import { unwrapApiAction } from "@/lib/api-action-result";

import {
  createSavedSearchAction,
  deleteSavedSearchAction,
  getSavedListingsAction,
  getSavedSearchesAction,
  removeSavedListingAction,
  saveListingAction,
  updateSavedSearchAction,
} from "./saved-items-actions";

export const savedItemsApi = {
  getListings: async (query: { page: number; pageSize: number }) =>
    unwrapApiAction(await getSavedListingsAction(query)),
  saveListing: async (listingId: string) => unwrapApiAction(await saveListingAction({ listingId })),
  removeListing: async (listingId: string) => unwrapApiAction(await removeSavedListingAction({ listingId })),
  getSearches: async (query: { page: number; pageSize: number }) =>
    unwrapApiAction(await getSavedSearchesAction(query)),
  createSearch: async (input: unknown) => unwrapApiAction(await createSavedSearchAction(input)),
  updateSearch: async (id: string, input: unknown) => unwrapApiAction(await updateSavedSearchAction(id, input)),
  deleteSearch: async (id: string) => unwrapApiAction(await deleteSavedSearchAction(id)),
};
