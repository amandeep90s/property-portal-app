import type { SellerListingGroup, SellerListingLifecycleAction } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  createSellerDraftAction,
  createSellerListingDuplicateAppealAction,
  deleteSellerDraftAction,
  deleteSellerDraftImageAction,
  getSellerDraftAction,
  getSellerDraftImagesAction,
  getSellerLocalitiesAction,
  getSellerPropertyTypesAction,
  listSellerListingsAction,
  selectSellerDraftCoverAction,
  submitSellerListingAction,
  updateSellerDraftAction,
  updateSellerListingLifecycleAction,
  uploadSellerDraftImageAction,
} from "./seller-listings-actions";

export const sellerListingsApi = {
  listListings: async (page: number, group: SellerListingGroup, q = "", sort = "UPDATED_DESC") =>
    unwrapApiAction(await listSellerListingsAction({ page, pageSize: 20, group, q, sort })),
  submitListing: async (id: string, input: unknown) => unwrapApiAction(await submitSellerListingAction(id, input)),
  updateLifecycle: async (id: string, action: SellerListingLifecycleAction) =>
    unwrapApiAction(await updateSellerListingLifecycleAction(id, action)),
  createDuplicateAppeal: async (id: string, input: unknown) =>
    unwrapApiAction(await createSellerListingDuplicateAppealAction(id, input)),
  getDraft: async (id: string) => unwrapApiAction(await getSellerDraftAction(id)),
  createDraft: async (input: unknown) => unwrapApiAction(await createSellerDraftAction(input)),
  updateDraft: async (id: string, input: unknown) => unwrapApiAction(await updateSellerDraftAction(id, input)),
  deleteDraft: async (id: string) => unwrapApiAction(await deleteSellerDraftAction(id)),
  getImages: async (id: string) => unwrapApiAction(await getSellerDraftImagesAction(id)),
  uploadImage: async (id: string, formData: FormData) =>
    unwrapApiAction(await uploadSellerDraftImageAction(id, formData)),
  deleteImage: async (id: string, imageId: string) => unwrapApiAction(await deleteSellerDraftImageAction(id, imageId)),
  setCover: async (id: string, imageId: string) => unwrapApiAction(await selectSellerDraftCoverAction(id, imageId)),
  getPropertyTypes: async (purpose: string) => unwrapApiAction(await getSellerPropertyTypesAction(purpose)),
  getLocalities: async (cityName: string) => unwrapApiAction(await getSellerLocalitiesAction(cityName)),
};
