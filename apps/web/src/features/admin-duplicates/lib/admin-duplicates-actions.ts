"use server";

import { duplicateAppealQuerySchema, duplicateCandidateQuerySchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import { getDuplicateAppeals, getDuplicateCandidates } from "./server-admin-duplicates-api";

export async function getDuplicateCandidatesAction(input: unknown) {
  return runApiAction(() => getDuplicateCandidates(duplicateCandidateQuerySchema.parse(input)));
}

export async function getDuplicateAppealsAction(input: unknown) {
  return runApiAction(() => getDuplicateAppeals(duplicateAppealQuerySchema.parse(input)));
}
