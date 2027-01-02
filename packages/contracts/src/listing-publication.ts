import { z } from "zod";
import { isWholeInrAmount } from "./whole-inr.js";

const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};

const purposeSchema = z.enum(["SALE", "RENT", "LEASE", "PG"]);
const listingStatusSchema = z.enum(["PENDING_REVIEW", "UNDER_REVIEW", "PUBLISHED", "REJECTED"]);
const sellerListingStatusSchema = z.enum([
  "DRAFT",
  "PENDING_REVIEW",
  "UNDER_REVIEW",
  "PUBLISHED",
  "REJECTED",
  "PAUSED",
  "SOLD",
  "RENTED",
  "LEASED",
  "EXPIRED",
  "ARCHIVED",
]);

export const listingAuthorityAttestationSchema = z.strictObject({
  authorityAttested: z.literal(true),
});

export const listingAuthorityAttestationNoticeVersion = "2026-12-24-v1";

export const submitListingResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.literal("PENDING_REVIEW"),
  submittedAt: z.iso.datetime(),
});

export const listingLifecycleResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["DRAFT", "PUBLISHED", "PAUSED", "SOLD", "RENTED", "LEASED", "EXPIRED"]),
  expiresAt: z.iso.datetime().nullable(),
  lastConfirmedAvailableAt: z.iso.datetime().nullable(),
  updatedAt: z.iso.datetime(),
});

export const sellerListingGroupSchema = z.enum(["DRAFTS", "IN_REVIEW", "ACTIVE", "APPEALS"]);
export const sellerListingListQuerySchema = z.strictObject({
  ...pagination,
  group: sellerListingGroupSchema.optional(),
  q: z.string().trim().max(120).optional(),
  sort: z.enum(["UPDATED_DESC", "UPDATED_ASC", "TITLE_ASC", "TITLE_DESC"]).default("UPDATED_DESC"),
});
export const sellerListingLifecycleActionSchema = z.enum([
  "pause",
  "confirm-availability",
  "mark-sold",
  "mark-rented",
  "mark-leased",
  "renew",
]);
export const sellerListingSummarySchema = z.strictObject({
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  purpose: purposeSchema,
  status: sellerListingStatusSchema,
  cityName: z.string(),
  locality: z.string().nullable(),
  price: z.string().nullable(),
  priceType: z.enum(["TOTAL", "MONTHLY", "YEARLY", "PER_UNIT", "PER_BED_MONTH", "PER_ROOM_MONTH"]),
  publishedAt: z.iso.datetime().nullable(),
  expiresAt: z.iso.datetime().nullable(),
  lastConfirmedAvailableAt: z.iso.datetime().nullable(),
  updatedAt: z.iso.datetime(),
  moderationReason: z.string().max(500).nullable(),
  duplicateCandidateId: z.uuid().nullable(),
  duplicateAppealStatus: z.enum(["PENDING", "UPHELD", "OVERTURNED"]).nullable(),
  coverImage: z.strictObject({ url: z.url(), expiresInSeconds: z.number().int().positive().nullable() }).nullable(),
});
export const sellerListingListResponseSchema = z.strictObject({
  items: z.array(sellerListingSummarySchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
  total: z.number().int().nonnegative(),
});

export const adminListingIdSchema = z.strictObject({ id: z.uuid() });
export const adminListingQueueQuerySchema = z.strictObject({
  ...pagination,
  status: z.enum(["PENDING_REVIEW", "UNDER_REVIEW"]).optional(),
});
export const adminListingRejectSchema = z.strictObject({
  reason: z.string().trim().min(1).max(500),
});

const adminListingQueueItemSchema = z.strictObject({
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  purpose: purposeSchema,
  status: z.enum(["PENDING_REVIEW", "UNDER_REVIEW"]),
  propertyType: z.string(),
  countryCode: z.string(),
  stateCode: z.string(),
  cityName: z.string(),
  locality: z.string().nullable(),
  submittedAt: z.iso.datetime().nullable(),
});
export const adminListingQueueResponseSchema = z.strictObject({
  items: z.array(adminListingQueueItemSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});
export const adminListingReviewResponseSchema = z.strictObject({
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  purpose: purposeSchema,
  status: z.enum(["PENDING_REVIEW", "UNDER_REVIEW"]),
  propertyType: z.string(),
  countryCode: z.string(),
  stateCode: z.string(),
  cityName: z.string(),
  locality: z.string().nullable(),
  address: z.string().nullable(),
  price: z.string().nullable(),
  priceType: z.enum(["TOTAL", "MONTHLY", "YEARLY", "PER_UNIT", "PER_BED_MONTH", "PER_ROOM_MONTH"]),
  negotiable: z.boolean(),
  areaValue: z.string().nullable(),
  areaUnit: z.enum(["SQFT", "SQYD", "SQM", "MARLA", "KANAL", "ACRE"]).nullable(),
  areaBasis: z.enum(["CARPET", "BUILT_UP", "SUPER_BUILT_UP", "PLOT", "UNSPECIFIED"]),
  bedrooms: z.number().int().nullable(),
  bathrooms: z.number().int().nullable(),
  furnishing: z.enum(["UNFURNISHED", "SEMI_FURNISHED", "FURNISHED", "NOT_APPLICABLE"]).nullable(),
  photoCount: z.number().int().min(0),
  identityVerified: z.boolean(),
  authorityAttestedAt: z.iso.datetime().nullable(),
  authorityStatus: z.enum(["PENDING", "UNDER_REVIEW", "APPROVED", "REJECTED", "REVOKED", "EXPIRED"]).nullable(),
  submittedAt: z.iso.datetime().nullable(),
});
export const adminListingDecisionResponseSchema = z.strictObject({
  id: z.uuid(),
  status: listingStatusSchema,
  reviewedAt: z.iso.datetime().nullable(),
});

const publicListingCriteriaFields = {
  purpose: purposeSchema.optional(),
  propertyTypeId: z.uuid().optional(),
  countryCode: z.string().trim().length(2).toUpperCase().optional(),
  stateCode: z.string().trim().min(1).max(12).toUpperCase().optional(),
  cityName: z.string().trim().min(1).max(120).optional(),
  localityId: z.uuid().optional(),
  minPrice: z.string().refine(isWholeInrAmount).optional(),
  maxPrice: z.string().refine(isWholeInrAmount).optional(),
  minAreaSqm: z
    .string()
    .refine((value) => /^(0|[1-9]\d{0,11})(\.\d{1,2})?$/.test(value) && Number(value) > 0)
    .optional(),
  maxAreaSqm: z
    .string()
    .refine((value) => /^(0|[1-9]\d{0,11})(\.\d{1,2})?$/.test(value) && Number(value) > 0)
    .optional(),
  bedrooms: z.coerce.number().int().min(0).max(50).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest"),
};

function isValidPublicListingPriceRange(query: { minPrice?: string; maxPrice?: string }): boolean {
  return (
    query.minPrice === undefined ||
    query.maxPrice === undefined ||
    !isWholeInrAmount(query.minPrice) ||
    !isWholeInrAmount(query.maxPrice) ||
    BigInt(query.minPrice) <= BigInt(query.maxPrice)
  );
}

const publicListingPriceRangeIssue = {
  message: "Minimum price must not exceed maximum price",
  path: ["minPrice"],
};

export const publicListingCriteriaSchema = z
  .strictObject(publicListingCriteriaFields)
  .refine(isValidPublicListingPriceRange, publicListingPriceRangeIssue)
  .refine(
    (query) =>
      query.minAreaSqm === undefined ||
      query.maxAreaSqm === undefined ||
      Number(query.minAreaSqm) <= Number(query.maxAreaSqm),
    {
      message: "Minimum area must not exceed maximum area",
      path: ["minAreaSqm"],
    },
  );

export const publicListingQuerySchema = z
  .strictObject({ ...pagination, ...publicListingCriteriaFields })
  .refine(isValidPublicListingPriceRange, publicListingPriceRangeIssue)
  .refine(
    (query) =>
      query.minAreaSqm === undefined ||
      query.maxAreaSqm === undefined ||
      Number(query.minAreaSqm) <= Number(query.maxAreaSqm),
    {
      message: "Minimum area must not exceed maximum area",
      path: ["minAreaSqm"],
    },
  );
export const publicListingSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(240)
  .regex(/^[a-z0-9-]+$/);

export const publicListingSummarySchema = z.strictObject({
  id: z.uuid(),
  slug: z.string(),
  coverImageUrl: z.url().nullable().optional(),
  title: z.string(),
  purpose: purposeSchema,
  propertyType: z.string(),
  countryCode: z.string(),
  countryName: z.string(),
  stateCode: z.string(),
  stateName: z.string(),
  cityName: z.string(),
  locality: z.string().nullable(),
  price: z.string().nullable(),
  priceType: z.enum(["TOTAL", "MONTHLY", "YEARLY", "PER_UNIT", "PER_BED_MONTH", "PER_ROOM_MONTH"]),
  negotiable: z.boolean(),
  areaValue: z.string().nullable(),
  areaUnit: z.enum(["SQFT", "SQYD", "SQM", "MARLA", "KANAL", "ACRE"]).nullable(),
  areaBasis: z.enum(["CARPET", "BUILT_UP", "SUPER_BUILT_UP", "PLOT", "UNSPECIFIED"]),
  bedrooms: z.number().int().nullable(),
  bathrooms: z.number().int().nullable(),
  publishedAt: z.iso.datetime(),
});

export const publicListingListResponseSchema = z.strictObject({
  items: z.array(publicListingSummarySchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export const publicSellerListingQuerySchema = z.strictObject({ ...pagination });
export const publicSellerListingListResponseSchema = publicListingListResponseSchema.extend({
  totalCount: z.number().int().nonnegative(),
});
export type PublicSellerListingQuery = z.infer<typeof publicSellerListingQuerySchema>;
export type PublicSellerListingListResponse = z.infer<typeof publicSellerListingListResponseSchema>;
export const publicListingResponseSchema = publicListingSummarySchema.extend({
  description: z.string(),
  seller: z
    .strictObject({
      username: z.string(),
      fullName: z.string(),
    })
    .nullable(),
  details: z
    .strictObject({
      availabilityDate: z.iso.date().nullable(),
      depositAmountInr: z.string().refine(isWholeInrAmount).nullable(),
      maintenanceAmountInr: z.string().refine(isWholeInrAmount).nullable(),
      maintenanceIncluded: z.boolean().nullable(),
      brokerageAmountInr: z.string().refine(isWholeInrAmount).nullable(),
      brokerageDisclosure: z.enum(["NONE", "AMOUNT", "NEGOTIABLE", "UNKNOWN"]),
      pgPriceBasis: z.enum(["PER_BED", "PER_ROOM", "WHOLE_PROPERTY"]).nullable(),
      pgSharingCapacity: z.number().int().min(1).nullable(),
      pgMeals: z.enum(["INCLUDED", "OPTIONAL", "NOT_PROVIDED", "UNKNOWN"]).nullable(),
    })
    .nullable(),
  furnishing: z.enum(["UNFURNISHED", "SEMI_FURNISHED", "FURNISHED", "NOT_APPLICABLE"]).nullable(),
});

export type SubmitListingResponse = z.infer<typeof submitListingResponseSchema>;
export type ListingAuthorityAttestation = z.infer<typeof listingAuthorityAttestationSchema>;
export type ListingLifecycleResponse = z.infer<typeof listingLifecycleResponseSchema>;
export type SellerListingListQuery = z.infer<typeof sellerListingListQuerySchema>;
export type SellerListingGroup = z.infer<typeof sellerListingGroupSchema>;
export type SellerListingLifecycleAction = z.infer<typeof sellerListingLifecycleActionSchema>;
export type SellerListingSummary = z.infer<typeof sellerListingSummarySchema>;
export type SellerListingListResponse = z.infer<typeof sellerListingListResponseSchema>;
export type AdminListingId = z.infer<typeof adminListingIdSchema>;
export type AdminListingQueueQuery = z.infer<typeof adminListingQueueQuerySchema>;
export type AdminListingReject = z.infer<typeof adminListingRejectSchema>;
export type AdminListingQueueResponse = z.infer<typeof adminListingQueueResponseSchema>;
export type AdminListingReviewResponse = z.infer<typeof adminListingReviewResponseSchema>;
export type AdminListingDecisionResponse = z.infer<typeof adminListingDecisionResponseSchema>;
export type PublicListingQuery = z.infer<typeof publicListingQuerySchema>;
export type PublicListingCriteria = z.infer<typeof publicListingCriteriaSchema>;
export type PublicListingSlug = z.infer<typeof publicListingSlugSchema>;
export type PublicListingSummary = z.infer<typeof publicListingSummarySchema>;
export type PublicListingListResponse = z.infer<typeof publicListingListResponseSchema>;
export type PublicListingResponse = z.infer<typeof publicListingResponseSchema>;
