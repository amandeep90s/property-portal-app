import { z } from "zod";

const count = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);

export const adminDashboardResponseSchema = z.strictObject({
  verificationQueue: z
    .strictObject({ pending: count, underReview: count })
    .nullable(),
  listings: z
    .strictObject({ pendingReview: count, published: count })
    .nullable(),
});

export type AdminDashboardResponse = z.infer<
  typeof adminDashboardResponseSchema
>;
