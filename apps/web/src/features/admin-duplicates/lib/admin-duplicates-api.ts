"use client";

import type { DuplicateAppealQuery, DuplicateCandidateQuery } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";
import { getDuplicateAppealsAction, getDuplicateCandidatesAction } from "./admin-duplicates-actions";

export const adminDuplicatesApi = {
  candidates: async (query: DuplicateCandidateQuery) => unwrapApiAction(await getDuplicateCandidatesAction(query)),
  appeals: async (query: DuplicateAppealQuery) => unwrapApiAction(await getDuplicateAppealsAction(query)),
};
