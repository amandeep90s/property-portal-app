"use client";

import type {
  DuplicateAppealDecision,
  DuplicateAppealQuery,
  DuplicateCandidateDecision,
  DuplicateCandidateQuery,
  DuplicateStartReview,
} from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  getDuplicateAppealsAction,
  getDuplicateCandidatesAction,
  getDuplicateComparisonAction,
  getDuplicateImagesAction,
  resolveDuplicateAppealAction,
  resolveDuplicateCandidateAction,
  startDuplicateReviewAction,
} from "./admin-duplicates-actions";

export const adminDuplicatesApi = {
  candidates: async (query: DuplicateCandidateQuery) => unwrapApiAction(await getDuplicateCandidatesAction(query)),
  appeals: async (query: DuplicateAppealQuery) => unwrapApiAction(await getDuplicateAppealsAction(query)),
  comparison: async (id: string) => unwrapApiAction(await getDuplicateComparisonAction(id)),
  images: async (id: string) => unwrapApiAction(await getDuplicateImagesAction(id)),
  startReview: async (id: string, input: DuplicateStartReview) =>
    unwrapApiAction(await startDuplicateReviewAction(id, input)),
  resolveCandidate: async (id: string, input: DuplicateCandidateDecision) =>
    unwrapApiAction(await resolveDuplicateCandidateAction(id, input)),
  resolveAppeal: async (id: string, input: DuplicateAppealDecision) =>
    unwrapApiAction(await resolveDuplicateAppealAction(id, input)),
};
