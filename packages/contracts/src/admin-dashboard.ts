import { z } from "zod";

const count = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);

export const adminDashboardResponseSchema = z.strictObject({
  verificationQueue: z
    .strictObject({ pending: count, underReview: count })
    .nullable(),
  listings: z
    .strictObject({
      pendingReview: count,
      published: count,
      activeInventory: count,
    })
    .nullable(),
  users: z.strictObject({ total: count }).nullable(),
  sellers: z.strictObject({ checkedWithPublishedListing: count }).nullable(),
  enquiries: z
    .strictObject({
      total: count,
      valid: count,
      spam: count,
      contactRevealed: count,
    })
    .nullable(),
});

export type AdminDashboardResponse = z.infer<
  typeof adminDashboardResponseSchema
>;
