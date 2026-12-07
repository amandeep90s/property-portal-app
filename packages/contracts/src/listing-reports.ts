import { z } from "zod";

export const listingDuplicateReportCreateSchema = z.strictObject({
  description: z.string().trim().min(1).max(2_000).optional(),
});

export const listingDuplicateReportResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.literal("OPEN"),
  createdAt: z.iso.datetime(),
});

export type ListingDuplicateReportCreate = z.infer<
  typeof listingDuplicateReportCreateSchema
>;
export type ListingDuplicateReportResponse = z.infer<
  typeof listingDuplicateReportResponseSchema
>;
