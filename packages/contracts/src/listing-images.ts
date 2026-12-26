import { z } from "zod";

export const listingImageParamsSchema = z.strictObject({
  id: z.uuid(),
  imageId: z.uuid(),
});

export const listingImageSchema = z.strictObject({
  id: z.uuid(),
  sortOrder: z.number().int().nonnegative(),
  isCover: z.boolean(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  url: z.url(),
  expiresInSeconds: z.literal(60).nullable(),
});

export const listingImageListResponseSchema = z.strictObject({
  items: z.array(listingImageSchema),
});

export const listingImageUploadResponseSchema = z.strictObject({
  id: z.uuid(),
});

export type ListingImageParams = z.infer<typeof listingImageParamsSchema>;
export type ListingImageListResponse = z.infer<typeof listingImageListResponseSchema>;
