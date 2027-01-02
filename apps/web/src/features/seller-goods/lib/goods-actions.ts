"use server";

import {
  goodsDraftIdSchema,
  goodsDraftInputSchema,
  goodsDraftListQuerySchema,
  goodsDraftPatchSchema,
  goodsImageParamsSchema,
  sellerGoodsLifecycleActionSchema,
  sellerGoodsLifecycleQuerySchema,
  sellerGoodsReviewQuerySchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import {
  changeSellerGoodsLifecycle,
  createGoodsDraft,
  deleteGoodsDraft,
  deleteGoodsDraftImage,
  getGoodsDraft,
  getGoodsDraftImages,
  listGoodsCategories,
  listGoodsDrafts,
  listSellerGoodsListings,
  listSellerGoodsReviews,
  returnRejectedGoodsToDraft,
  selectGoodsDraftCover,
  submitGoodsDraft,
  updateGoodsDraft,
  uploadGoodsDraftImage,
} from "./server-goods-api";

export async function listGoodsCategoriesAction() {
  return runApiAction(() => listGoodsCategories());
}

export async function getGoodsDraftImagesAction(id: unknown) {
  return runApiAction(() => getGoodsDraftImages(goodsDraftIdSchema.parse({ id }).id));
}

export async function uploadGoodsDraftImageAction(id: unknown, formData: FormData) {
  return runApiAction(() => uploadGoodsDraftImage(goodsDraftIdSchema.parse({ id }).id, formData));
}

export async function deleteGoodsDraftImageAction(id: unknown, imageId: unknown) {
  return runApiAction(() => {
    const parsed = goodsImageParamsSchema.parse({ id, imageId });
    return deleteGoodsDraftImage(parsed.id, parsed.imageId);
  });
}

export async function selectGoodsDraftCoverAction(id: unknown, imageId: unknown) {
  return runApiAction(() => {
    const parsed = goodsImageParamsSchema.parse({ id, imageId });
    return selectGoodsDraftCover(parsed.id, parsed.imageId);
  });
}

export async function listGoodsDraftsAction(input: unknown) {
  return runApiAction(() => listGoodsDrafts(goodsDraftListQuerySchema.parse(input)));
}

export async function getGoodsDraftAction(id: unknown) {
  return runApiAction(() => getGoodsDraft(goodsDraftIdSchema.parse({ id }).id));
}

export async function createGoodsDraftAction(input: unknown) {
  return runApiAction(() => createGoodsDraft(goodsDraftInputSchema.parse(input)));
}

export async function updateGoodsDraftAction(id: unknown, input: unknown) {
  return runApiAction(() => updateGoodsDraft(goodsDraftIdSchema.parse({ id }).id, goodsDraftPatchSchema.parse(input)));
}

export async function deleteGoodsDraftAction(id: unknown) {
  return runApiAction(() => deleteGoodsDraft(goodsDraftIdSchema.parse({ id }).id));
}

export async function submitGoodsDraftAction(id: unknown) {
  return runApiAction(() => submitGoodsDraft(goodsDraftIdSchema.parse({ id }).id));
}

export async function listSellerGoodsReviewsAction(input: unknown) {
  return runApiAction(() => listSellerGoodsReviews(sellerGoodsReviewQuerySchema.parse(input)));
}

export async function returnRejectedGoodsToDraftAction(id: unknown) {
  return runApiAction(() => returnRejectedGoodsToDraft(goodsDraftIdSchema.parse({ id }).id));
}

export async function listSellerGoodsListingsAction(input: unknown) {
  return runApiAction(() => listSellerGoodsListings(sellerGoodsLifecycleQuerySchema.parse(input)));
}

export async function changeSellerGoodsLifecycleAction(id: unknown, input: unknown) {
  return runApiAction(() =>
    changeSellerGoodsLifecycle(goodsDraftIdSchema.parse({ id }).id, sellerGoodsLifecycleActionSchema.parse(input)),
  );
}
