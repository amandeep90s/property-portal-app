"use server";

import {
  duplicateAppealDecisionSchema,
  duplicateAppealQuerySchema,
  duplicateCandidateDecisionSchema,
  duplicateCandidateQuerySchema,
  duplicateIdSchema,
  duplicateStartReviewSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import {
  getDuplicateAppeals,
  getDuplicateCandidates,
  getDuplicateComparison,
  getDuplicateImages,
  resolveDuplicateAppeal,
  resolveDuplicateCandidate,
  startDuplicateReview,
} from "./server-admin-duplicates-api";

export async function getDuplicateCandidatesAction(input: unknown) {
  return runApiAction(() => getDuplicateCandidates(duplicateCandidateQuerySchema.parse(input)));
}

export async function getDuplicateAppealsAction(input: unknown) {
  return runApiAction(() => getDuplicateAppeals(duplicateAppealQuerySchema.parse(input)));
}

export async function getDuplicateComparisonAction(id: unknown) {
  return runApiAction(() => getDuplicateComparison(duplicateIdSchema.parse({ id }).id));
}

export async function getDuplicateImagesAction(id: unknown) {
  return runApiAction(() => getDuplicateImages(duplicateIdSchema.parse({ id }).id));
}

export async function startDuplicateReviewAction(id: unknown, input: unknown) {
  return runApiAction(() =>
    startDuplicateReview(duplicateIdSchema.parse({ id }).id, duplicateStartReviewSchema.parse(input)),
  );
}

export async function resolveDuplicateCandidateAction(id: unknown, input: unknown) {
  return runApiAction(() =>
    resolveDuplicateCandidate(duplicateIdSchema.parse({ id }).id, duplicateCandidateDecisionSchema.parse(input)),
  );
}

export async function resolveDuplicateAppealAction(id: unknown, input: unknown) {
  return runApiAction(() =>
    resolveDuplicateAppeal(duplicateIdSchema.parse({ id }).id, duplicateAppealDecisionSchema.parse(input)),
  );
}
