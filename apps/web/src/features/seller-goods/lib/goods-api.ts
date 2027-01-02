import type { SellerGoodsLifecycleAction } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  changeSellerGoodsLifecycleAction,
  createGoodsDraftAction,
  deleteGoodsDraftAction,
  deleteGoodsDraftImageAction,
  getGoodsDraftAction,
  getGoodsDraftImagesAction,
  listGoodsCategoriesAction,
  listGoodsDraftsAction,
  listSellerGoodsListingsAction,
  listSellerGoodsReviewsAction,
  returnRejectedGoodsToDraftAction,
  selectGoodsDraftCoverAction,
  submitGoodsDraftAction,
  updateGoodsDraftAction,
  uploadGoodsDraftImageAction,
} from "./goods-actions";

export const goodsApi = {
  categories: async () => unwrapApiAction(await listGoodsCategoriesAction()),
  list: async (page: number, q = "", sort = "UPDATED_DESC") =>
    unwrapApiAction(await listGoodsDraftsAction({ page, pageSize: 20, q, sort })),
  get: async (id: string) => unwrapApiAction(await getGoodsDraftAction(id)),
  create: async (input: unknown) => unwrapApiAction(await createGoodsDraftAction(input)),
  update: async (id: string, input: unknown) => unwrapApiAction(await updateGoodsDraftAction(id, input)),
  remove: async (id: string) => unwrapApiAction(await deleteGoodsDraftAction(id)),
  getImages: async (id: string) => unwrapApiAction(await getGoodsDraftImagesAction(id)),
  uploadImage: async (id: string, formData: FormData) =>
    unwrapApiAction(await uploadGoodsDraftImageAction(id, formData)),
  deleteImage: async (id: string, imageId: string) => unwrapApiAction(await deleteGoodsDraftImageAction(id, imageId)),
  setCover: async (id: string, imageId: string) => unwrapApiAction(await selectGoodsDraftCoverAction(id, imageId)),
  submit: async (id: string) => unwrapApiAction(await submitGoodsDraftAction(id)),
  listReviews: async (page: number, q = "", sort = "UPDATED_DESC") =>
    unwrapApiAction(await listSellerGoodsReviewsAction({ page, pageSize: 20, q, sort })),
  returnToDraft: async (id: string) => unwrapApiAction(await returnRejectedGoodsToDraftAction(id)),
  listListings: async (page: number, q = "", sort = "UPDATED_DESC") =>
    unwrapApiAction(await listSellerGoodsListingsAction({ page, pageSize: 20, q, sort })),
  changeLifecycle: async (id: string, input: SellerGoodsLifecycleAction) =>
    unwrapApiAction(await changeSellerGoodsLifecycleAction(id, input)),
};
