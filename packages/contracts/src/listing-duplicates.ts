import { z } from "zod";
import {
  adminListingReviewResponseSchema,
  sellerListingSummarySchema,
} from "./listing-publication.js";
import { listingImageListResponseSchema } from "./listing-images.js";

const reason = z.string().trim().min(1).max(500);
const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};
const page = {
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
};
const candidateStatus = z.enum([
  "PENDING",
  "DUPLICATE",
  "NOT_DUPLICATE",
  "AUTHORIZED_CO_LISTING",
]);
const appealStatus = z.enum(["PENDING", "UPHELD", "OVERTURNED"]);

export const duplicateIdSchema = z.strictObject({ id: z.uuid() });
export const duplicatePageQuerySchema = z.strictObject(pagination);
export const duplicateCandidateQuerySchema = z.strictObject({
  ...pagination,
  status: candidateStatus.optional(),
});
export const duplicateAppealQuerySchema = z.strictObject({
  ...pagination,
  status: appealStatus.optional(),
});
export const duplicateStartReviewSchema = z.strictObject({
  listingId: z.uuid(),
  reason,
});
export const duplicateCandidateDecisionSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("DUPLICATE"),
    listingId: z.uuid(),
    reason,
  }),
  z.strictObject({ status: z.literal("NOT_DUPLICATE"), reason }),
  z.strictObject({ status: z.literal("AUTHORIZED_CO_LISTING"), reason }),
]);
export const duplicateAppealCreateSchema = z.strictObject({
  candidateId: z.uuid(),
  reason,
});
export const duplicateAppealDecisionSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("UPHELD"), reason }),
  z.strictObject({
    status: z.literal("OVERTURNED"),
    outcome: z.enum(["NOT_DUPLICATE", "AUTHORIZED_CO_LISTING"]),
    reason,
  }),
]);
export const duplicateCandidateListResponseSchema = z.strictObject({
  ...page,
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      listingId: z.uuid(),
      candidateListingId: z.uuid(),
      similarityScore: z.string(),
      matchedSignals: z.json(),
      status: candidateStatus,
      rejectedListingId: z.uuid().nullable(),
      reason: z.string().nullable(),
      reviewedById: z.uuid().nullable(),
      reviewedAt: z.iso.datetime().nullable(),
      createdAt: z.iso.datetime(),
    }),
  ),
});
export const duplicateComparisonListingSchema = adminListingReviewResponseSchema
  .omit({ identityVerified: true, authorityStatus: true, submittedAt: true })
  .extend({
    status: sellerListingSummarySchema.shape.status,
    isDeleted: z.boolean(),
  });
export const duplicateCandidateComparisonResponseSchema = z.strictObject({
  candidateId: z.uuid(),
  listing: duplicateComparisonListingSchema,
  candidateListing: duplicateComparisonListingSchema,
});
export const duplicateCandidateImagesResponseSchema = z.strictObject({
  listing: listingImageListResponseSchema,
  candidateListing: listingImageListResponseSchema,
});
export const duplicateSellerDecisionListResponseSchema = z.strictObject({
  ...page,
  items: z.array(
    z.strictObject({
      candidateId: z.uuid(),
      listingId: z.uuid(),
      reason: z.string(),
      reviewedAt: z.iso.datetime(),
    }),
  ),
});
const appealItemSchema = z.strictObject({
  id: z.uuid(),
  candidateId: z.uuid(),
  listingId: z.uuid(),
  reason: z.string(),
  status: appealStatus,
  reviewReason: z.string().nullable(),
  reviewedById: z.uuid().nullable(),
  reviewedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});
export const duplicateAppealListResponseSchema = z.strictObject({
  ...page,
  items: z.array(appealItemSchema),
});
export const duplicateSellerAppealListResponseSchema = z.strictObject({
  ...page,
  items: z.array(
    appealItemSchema.omit({ reviewReason: true, reviewedById: true }),
  ),
});
export const duplicateCandidateDecisionResponseSchema = z.strictObject({
  id: z.uuid(),
  status: candidateStatus,
});
export const duplicateListingReviewResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.literal("PENDING_REVIEW"),
});
export const duplicateAppealResponseSchema = z.strictObject({
  id: z.uuid(),
  candidateId: z.uuid(),
  listingId: z.uuid(),
  status: appealStatus,
});

export type DuplicateId = z.infer<typeof duplicateIdSchema>;
export type DuplicatePageQuery = z.infer<typeof duplicatePageQuerySchema>;
export type DuplicateCandidateQuery = z.infer<
  typeof duplicateCandidateQuerySchema
>;
export type DuplicateAppealQuery = z.infer<typeof duplicateAppealQuerySchema>;
export type DuplicateStartReview = z.infer<typeof duplicateStartReviewSchema>;
export type DuplicateCandidateDecision = z.infer<
  typeof duplicateCandidateDecisionSchema
>;
export type DuplicateAppealCreate = z.infer<typeof duplicateAppealCreateSchema>;
export type DuplicateAppealDecision = z.infer<
  typeof duplicateAppealDecisionSchema
>;
export type DuplicateCandidateListResponse = z.infer<
  typeof duplicateCandidateListResponseSchema
>;
export type DuplicateComparisonListing = z.infer<
  typeof duplicateComparisonListingSchema
>;
export type DuplicateCandidateComparisonResponse = z.infer<
  typeof duplicateCandidateComparisonResponseSchema
>;
export type DuplicateSellerDecisionListResponse = z.infer<
  typeof duplicateSellerDecisionListResponseSchema
>;
export type DuplicateAppealListResponse = z.infer<
  typeof duplicateAppealListResponseSchema
>;
export type DuplicateSellerAppealListResponse = z.infer<
  typeof duplicateSellerAppealListResponseSchema
>;
export type DuplicateAppealResponse = z.infer<
  typeof duplicateAppealResponseSchema
>;
export type DuplicateCandidateDecisionResponse = z.infer<
  typeof duplicateCandidateDecisionResponseSchema
>;
export type DuplicateListingReviewResponse = z.infer<
  typeof duplicateListingReviewResponseSchema
>;
