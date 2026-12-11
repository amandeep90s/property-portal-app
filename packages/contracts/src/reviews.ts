import { z } from "zod";
import { profileUsernameSchema } from "./profiles.js";

const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};

export const reviewContextTypeSchema = z.enum(["USER", "LISTING", "SERVICE"]);

const createReviewFields = {
  rating: z.number().int().min(1).max(5),
  review: z.string().trim().min(1).max(2_000).optional(),
};

export const createReviewSchema = z.discriminatedUnion("contextType", [
  z.strictObject({
    contextType: z.literal("USER"),
    targetUsername: profileUsernameSchema,
    ...createReviewFields,
  }),
  z.strictObject({
    contextType: z.literal("LISTING"),
    contextId: z.uuid(),
    ...createReviewFields,
  }),
  z.strictObject({
    contextType: z.literal("SERVICE"),
    contextId: z.uuid(),
    ...createReviewFields,
  }),
]);

export const reviewCreateResponseSchema = z.strictObject({
  id: z.uuid(),
  contextType: reviewContextTypeSchema,
  contextId: z.uuid(),
  status: z.literal("PENDING"),
  createdAt: z.iso.datetime(),
});

export const publicReviewQuerySchema = z.strictObject(pagination);

export const publicReviewListParamsSchema = z.strictObject({
  username: profileUsernameSchema,
});

export const publicListingReviewListParamsSchema = z.strictObject({
  listingId: z.uuid(),
});

export const publicServiceReviewListParamsSchema = z.strictObject({
  serviceId: z.uuid(),
});

export const publicReviewListResponseSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      reviewer: z
        .strictObject({
          username: z.string(),
          fullName: z.string(),
        })
        .nullable(),
      contextType: reviewContextTypeSchema,
      contextId: z.uuid(),
      listingId: z.uuid().nullable(),
      serviceId: z.uuid().nullable(),
      rating: z.number().int().min(1).max(5),
      review: z.string().nullable(),
      createdAt: z.iso.datetime(),
    }),
  ),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
  totalApproved: z.number().int().min(0),
  averageRating: z.number().min(1).max(5).nullable(),
});

export const publicListingReviewListResponseSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      reviewer: z
        .strictObject({
          username: z.string(),
          fullName: z.string(),
        })
        .nullable(),
      rating: z.number().int().min(1).max(5),
      review: z.string().nullable(),
      createdAt: z.iso.datetime(),
    }),
  ),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
  totalApproved: z.number().int().min(0),
  averageRating: z.number().min(1).max(5).nullable(),
});

export const publicServiceReviewListResponseSchema =
  publicListingReviewListResponseSchema;

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type PublicReviewQuery = z.infer<typeof publicReviewQuerySchema>;
export type ReviewCreateResponse = z.infer<typeof reviewCreateResponseSchema>;
export type PublicReviewListResponse = z.infer<
  typeof publicReviewListResponseSchema
>;
export type PublicListingReviewListResponse = z.infer<
  typeof publicListingReviewListResponseSchema
>;
export type PublicServiceReviewListResponse = z.infer<
  typeof publicServiceReviewListResponseSchema
>;
