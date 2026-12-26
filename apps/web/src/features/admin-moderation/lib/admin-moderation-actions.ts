"use server";

import {
  adminReportQuerySchema,
  adminReportResolutionSchema,
  adminReviewQuerySchema,
  adminReviewStatusSchema,
  moderationIdSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import { changeReview, getReports, getReviews, resolveReport } from "./server-admin-moderation-api";

export async function getReportsAction(input: unknown) {
  return runApiAction(() => getReports(adminReportQuerySchema.parse(input)));
}

export async function getReviewsAction(input: unknown) {
  return runApiAction(() => getReviews(adminReviewQuerySchema.parse(input)));
}

export async function resolveReportAction(input: unknown) {
  return runApiAction(() => {
    const parsed = moderationIdSchema.extend({ decision: adminReportResolutionSchema }).parse(input);
    return resolveReport(parsed.id, parsed.decision);
  });
}

export async function changeReviewAction(input: unknown) {
  return runApiAction(() => {
    const parsed = moderationIdSchema.extend({ decision: adminReviewStatusSchema }).parse(input);
    return changeReview(parsed.id, parsed.decision);
  });
}
