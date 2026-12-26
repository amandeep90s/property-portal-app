"use client";

import type { AdminGoodsDecision, AdminGoodsQuery } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import { decideAdminGoodsAction, getAdminGoodsAction } from "./admin-goods-actions";

export const adminGoodsApi = {
  getQueue: async (query: AdminGoodsQuery) => unwrapApiAction(await getAdminGoodsAction(query)),
  decide: async (id: string, decision: AdminGoodsDecision) =>
    unwrapApiAction(await decideAdminGoodsAction({ id, decision })),
};
