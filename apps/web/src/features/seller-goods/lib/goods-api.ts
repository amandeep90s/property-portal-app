import type { SellerGoodsLifecycleAction } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  changeSellerGoodsLifecycleAction,
  createGoodsDraftAction,
  deleteGoodsDraftAction,
  getGoodsDraftAction,
  listGoodsCategoriesAction,
  listGoodsDraftsAction,
  listSellerGoodsListingsAction,
  listSellerGoodsReviewsAction,
  returnRejectedGoodsToDraftAction,
  submitGoodsDraftAction,
  updateGoodsDraftAction,
} from "./goods-actions";

export const goodsApi = {
  categories: async () => unwrapApiAction(await listGoodsCategoriesAction()),
  list: async (page: number) => unwrapApiAction(await listGoodsDraftsAction({ page, pageSize: 20 })),
  get: async (id: string) => unwrapApiAction(await getGoodsDraftAction(id)),
  create: async (input: unknown) => unwrapApiAction(await createGoodsDraftAction(input)),
  update: async (id: string, input: unknown) => unwrapApiAction(await updateGoodsDraftAction(id, input)),
  remove: async (id: string) => unwrapApiAction(await deleteGoodsDraftAction(id)),
  submit: async (id: string) => unwrapApiAction(await submitGoodsDraftAction(id)),
  listReviews: async (page: number) => unwrapApiAction(await listSellerGoodsReviewsAction({ page, pageSize: 20 })),
  returnToDraft: async (id: string) => unwrapApiAction(await returnRejectedGoodsToDraftAction(id)),
  listListings: async (page: number) => unwrapApiAction(await listSellerGoodsListingsAction({ page, pageSize: 20 })),
  changeLifecycle: async (id: string, input: SellerGoodsLifecycleAction) =>
    unwrapApiAction(await changeSellerGoodsLifecycleAction(id, input)),
};
