import { z } from "zod";
import { publicListingSummarySchema } from "./listing-publication.js";

const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};

export const savedListingInputSchema = z.strictObject({
  listingId: z.uuid(),
});

export const savedListingIdSchema = z.strictObject({
  listingId: z.uuid(),
});

export const savedListingListQuerySchema = z.strictObject(pagination);

export const savedListingResponseSchema = z.strictObject({
  savedAt: z.iso.datetime(),
  listing: publicListingSummarySchema,
});

export const savedListingListResponseSchema = z.strictObject({
  items: z.array(savedListingResponseSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export type SavedListingInput = z.infer<typeof savedListingInputSchema>;
export type SavedListingListQuery = z.infer<typeof savedListingListQuerySchema>;
export type SavedListingResponse = z.infer<typeof savedListingResponseSchema>;
export type SavedListingListResponse = z.infer<
  typeof savedListingListResponseSchema
>;
