import { unwrapApiAction } from "@/lib/api-action-result";
import {
  createSellerDraftAction,
  deleteSellerDraftAction,
  deleteSellerDraftImageAction,
  getSellerDraftAction,
  getSellerDraftImagesAction,
  getSellerLocalitiesAction,
  getSellerPropertyTypesAction,
  listSellerDraftsAction,
  selectSellerDraftCoverAction,
  updateSellerDraftAction,
  uploadSellerDraftImageAction,
} from "./seller-listings-actions";

export const sellerListingsApi = {
  listDrafts: async (page: number) => unwrapApiAction(await listSellerDraftsAction({ page, pageSize: 20 })),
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
