import { z } from "zod";

const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};

export const listingAuthorityTypeSchema = z.enum([
  "OWNER",
  "AUTHORIZED_REPRESENTATIVE",
  "AUTHORIZED_DEALER",
]);
export const listingAuthorityDocumentTypeSchema = z.enum([
  "PROPERTY_TAX_RECORD",
  "UTILITY_BILL",
  "SALE_DEED_EXCERPT",
  "ALLOTMENT_LETTER",
  "OWNER_AUTHORIZATION",
]);
export const listingAuthorizationIdSchema = z.strictObject({ id: z.uuid() });
export const createListingAuthorizationSchema = z.strictObject({
  authorityType: listingAuthorityTypeSchema,
  documentType: listingAuthorityDocumentTypeSchema,
});
export const listingAuthorizationResponseSchema = z.strictObject({
  id: z.uuid(),
  listingId: z.uuid(),
  authorityType: listingAuthorityTypeSchema,
  status: z.enum([
    "PENDING",
    "UNDER_REVIEW",
    "APPROVED",
    "REJECTED",
    "REVOKED",
    "EXPIRED",
  ]),
  rejectionReason: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const listingAuthorizationListResponseSchema = z.strictObject({
  items: z.array(listingAuthorizationResponseSchema),
});
export const sellerListingAuthorizationsQuerySchema = z.strictObject({
  listingId: z.uuid(),
});

export const adminListingAuthorizationQueueQuerySchema = z.strictObject({
  ...pagination,
  status: z.enum(["PENDING", "UNDER_REVIEW"]).optional(),
});
export const adminListingAuthorizationQueueResponseSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      listingId: z.uuid(),
      listingSlug: z.string(),
      listingTitle: z.string(),
      authorityType: listingAuthorityTypeSchema,
      status: z.enum(["PENDING", "UNDER_REVIEW"]),
      countryCode: z.string(),
      stateCode: z.string(),
      cityName: z.string(),
      submittedAt: z.iso.datetime(),
    }),
  ),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});
export const adminListingAuthorizationRejectSchema = z.strictObject({
  reason: z.string().trim().min(1).max(500),
});
export const adminListingAuthorizationDecisionResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["UNDER_REVIEW", "APPROVED", "REJECTED"]),
  reviewedAt: z.iso.datetime().nullable(),
});
export const listingAuthorizationDocumentListResponseSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      documentType: listingAuthorityDocumentTypeSchema,
      mimeType: z.string().min(1),
      fileSize: z.number().int().positive(),
      uploadedAt: z.iso.datetime(),
    }),
  ),
});
export const listingAuthorizationDocumentAccessResponseSchema = z.strictObject({
  url: z.url(),
  expiresInSeconds: z.number().int().positive(),
});

export type ListingAuthorityType = z.infer<typeof listingAuthorityTypeSchema>;
export type ListingAuthorityDocumentType = z.infer<
  typeof listingAuthorityDocumentTypeSchema
>;
export type CreateListingAuthorization = z.infer<
  typeof createListingAuthorizationSchema
>;
export type ListingAuthorizationId = z.infer<
  typeof listingAuthorizationIdSchema
>;
export type ListingAuthorizationResponse = z.infer<
  typeof listingAuthorizationResponseSchema
>;
export type ListingAuthorizationListResponse = z.infer<
  typeof listingAuthorizationListResponseSchema
>;
export type SellerListingAuthorizationsQuery = z.infer<
  typeof sellerListingAuthorizationsQuerySchema
>;
export type AdminListingAuthorizationQueueQuery = z.infer<
  typeof adminListingAuthorizationQueueQuerySchema
>;
export type AdminListingAuthorizationQueueResponse = z.infer<
  typeof adminListingAuthorizationQueueResponseSchema
>;
export type AdminListingAuthorizationReject = z.infer<
  typeof adminListingAuthorizationRejectSchema
>;
export type AdminListingAuthorizationDecisionResponse = z.infer<
  typeof adminListingAuthorizationDecisionResponseSchema
>;
export type ListingAuthorizationDocumentListResponse = z.infer<
  typeof listingAuthorizationDocumentListResponseSchema
>;
export type ListingAuthorizationDocumentAccessResponse = z.infer<
  typeof listingAuthorizationDocumentAccessResponseSchema
>;
