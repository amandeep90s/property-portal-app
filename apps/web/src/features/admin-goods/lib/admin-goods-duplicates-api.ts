"use client";

import type { AdminGoodsDuplicateDecision, AdminGoodsDuplicateQuery } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import { listAdminGoodsDuplicatesAction, resolveAdminGoodsDuplicateAction } from "./admin-goods-duplicates-actions";

export const adminGoodsDuplicatesApi = {
  list: async (query: AdminGoodsDuplicateQuery) => unwrapApiAction(await listAdminGoodsDuplicatesAction(query)),
  resolve: async (input: AdminGoodsDuplicateDecision) => unwrapApiAction(await resolveAdminGoodsDuplicateAction(input)),
};
