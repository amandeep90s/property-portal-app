"use client";

import type { AdminReportQuery, AdminReportResolution, AdminReviewQuery, AdminReviewStatus } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  changeReviewAction,
  getReportsAction,
  getReviewsAction,
  resolveReportAction,
} from "./admin-moderation-actions";

export const adminModerationApi = {
  reports: async (query: AdminReportQuery) => unwrapApiAction(await getReportsAction(query)),
  reviews: async (query: AdminReviewQuery) => unwrapApiAction(await getReviewsAction(query)),
  resolveReport: async (id: string, decision: AdminReportResolution) =>
    unwrapApiAction(await resolveReportAction({ id, decision })),
  changeReview: async (id: string, decision: AdminReviewStatus) =>
    unwrapApiAction(await changeReviewAction({ id, decision })),
};
