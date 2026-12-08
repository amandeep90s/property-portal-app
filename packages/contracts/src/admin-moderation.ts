import { z } from "zod";

const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};
const reviewStatus = z.enum(["PENDING", "APPROVED", "REJECTED", "HIDDEN"]);
const reportStatus = z.enum(["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"]);
const reason = z.string().trim().min(1).max(500);

export const moderationIdSchema = z.strictObject({ id: z.uuid() });
export const adminReviewQuerySchema = z.strictObject({
  ...pagination,
  status: reviewStatus.optional(),
});
export const adminReportQuerySchema = z.strictObject({
  ...pagination,
  status: reportStatus.optional(),
});
export const adminReviewStatusSchema = z.strictObject({
  status: z.enum(["APPROVED", "REJECTED", "HIDDEN"]),
  reason,
});
export const adminReportResolutionSchema = z.strictObject({
  status: z.enum(["RESOLVED", "DISMISSED"]),
  reason,
});
const page = {
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
};
export const adminReviewListResponseSchema = z.strictObject({
  ...page,
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      reviewerUserId: z.uuid(),
      reviewedUserId: z.uuid(),
      contextType: z.enum(["USER", "LISTING", "SERVICE"]),
      contextId: z.uuid(),
      listingId: z.uuid().nullable(),
      serviceId: z.uuid().nullable(),
      rating: z.number().int().min(1).max(5),
      review: z.string().nullable(),
      status: reviewStatus,
      createdAt: z.iso.datetime(),
    }),
  ),
});
export const adminReportListResponseSchema = z.strictObject({
  ...page,
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      reporterUserId: z.uuid().nullable(),
      targetType: z.enum(["USER", "LISTING", "REVIEW", "SERVICE"]),
      targetId: z.uuid(),
      reason: z.enum([
        "SPAM",
        "SCAM",
        "INACCURATE_INFORMATION",
        "DUPLICATE_LISTING",
        "HARASSMENT",
        "PROHIBITED_CONTENT",
        "OTHER",
      ]),
      description: z.string().nullable(),
      status: reportStatus,
      createdAt: z.iso.datetime(),
    }),
  ),
});
export const adminReviewStatusResponseSchema = z.strictObject({
  id: z.uuid(),
  status: reviewStatus,
});
export const adminReportResolutionResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["RESOLVED", "DISMISSED"]),
});

export type ModerationId = z.infer<typeof moderationIdSchema>;
export type AdminReviewQuery = z.infer<typeof adminReviewQuerySchema>;
export type AdminReportQuery = z.infer<typeof adminReportQuerySchema>;
export type AdminReviewStatus = z.infer<typeof adminReviewStatusSchema>;
export type AdminReportResolution = z.infer<typeof adminReportResolutionSchema>;
export type AdminReviewListResponse = z.infer<
  typeof adminReviewListResponseSchema
>;
export type AdminReportListResponse = z.infer<
  typeof adminReportListResponseSchema
>;
export type AdminReviewStatusResponse = z.infer<
  typeof adminReviewStatusResponseSchema
>;
export type AdminReportResolutionResponse = z.infer<
  typeof adminReportResolutionResponseSchema
>;
