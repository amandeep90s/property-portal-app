"use server";

import { adminGoodsDecisionSchema, adminGoodsQuerySchema, goodsDraftIdSchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import { decideAdminGoods, getAdminGoods } from "./server-admin-goods-api";

export async function getAdminGoodsAction(input: unknown) {
  return runApiAction(() => getAdminGoods(adminGoodsQuerySchema.parse(input)));
}

export async function decideAdminGoodsAction(input: unknown) {
  return runApiAction(() => {
    const parsed = goodsDraftIdSchema.extend({ decision: adminGoodsDecisionSchema }).parse(input);
    return decideAdminGoods(parsed.id, parsed.decision);
  });
}
