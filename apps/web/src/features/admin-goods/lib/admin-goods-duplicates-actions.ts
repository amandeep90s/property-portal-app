"use server";

import { adminGoodsDuplicateDecisionSchema, adminGoodsDuplicateQuerySchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import { listAdminGoodsDuplicates, resolveAdminGoodsDuplicate } from "./server-admin-goods-duplicates-api";

export async function listAdminGoodsDuplicatesAction(input: unknown) {
  return runApiAction(() => listAdminGoodsDuplicates(adminGoodsDuplicateQuerySchema.parse(input)));
}

export async function resolveAdminGoodsDuplicateAction(input: unknown) {
  return runApiAction(() => resolveAdminGoodsDuplicate(adminGoodsDuplicateDecisionSchema.parse(input)));
}
