"use server";

import {
  goodsDraftIdSchema,
  goodsDraftInputSchema,
  goodsDraftListQuerySchema,
  goodsDraftPatchSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import {
  createGoodsDraft,
  deleteGoodsDraft,
  getGoodsDraft,
  listGoodsCategories,
  listGoodsDrafts,
  updateGoodsDraft,
} from "./server-goods-api";

export async function listGoodsCategoriesAction() {
  return runApiAction(() => listGoodsCategories());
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
