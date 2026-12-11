import "server-only";

import {
  adminReportListResponseSchema,
  adminReportQuerySchema,
  adminReportResolutionResponseSchema,
  adminReportResolutionSchema,
  adminReviewListResponseSchema,
  adminReviewQuerySchema,
  adminReviewStatusResponseSchema,
  adminReviewStatusSchema,
  moderationIdSchema,
  type AdminReportQuery,
  type AdminReportResolution,
  type AdminReviewQuery,
  type AdminReviewStatus,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getReports(query: AdminReportQuery) {
  const parsed = adminReportQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsed.page),
    pageSize: String(parsed.pageSize),
    ...(parsed.status ? { status: parsed.status } : {}),
  });
  return apiClient.request(`admin/reports?${search}`, adminReportListResponseSchema, {
    cache: "no-store",
  });
}

export async function getReviews(query: AdminReviewQuery) {
  const parsed = adminReviewQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsed.page),
    pageSize: String(parsed.pageSize),
    ...(parsed.status ? { status: parsed.status } : {}),
  });
  return apiClient.request(`admin/reviews?${search}`, adminReviewListResponseSchema, {
    cache: "no-store",
  });
}

export async function resolveReport(id: string, input: AdminReportResolution) {
  const parsedId = moderationIdSchema.parse({ id });
  const parsed = adminReportResolutionSchema.parse(input);
  return apiClient.request(`admin/reports/${parsedId.id}/resolve`, adminReportResolutionResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsed),
    cache: "no-store",
  });
}

export async function changeReview(id: string, input: AdminReviewStatus) {
  const parsedId = moderationIdSchema.parse({ id });
  const parsed = adminReviewStatusSchema.parse(input);
  return apiClient.request(`admin/reviews/${parsedId.id}/status`, adminReviewStatusResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsed),
    cache: "no-store",
  });
}
