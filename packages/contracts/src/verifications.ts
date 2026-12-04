import { z } from "zod";

export const verificationListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const verificationResponseSchema = z.object({
  id: z.string(),
  verificationType: z.enum([
    "IDENTITY",
    "DEALER_BUSINESS",
    "RERA_AGENT_REGISTRATION",
  ]),
  status: z.enum([
    "NOT_SUBMITTED",
    "PENDING",
    "UNDER_REVIEW",
    "VERIFIED",
    "REJECTED",
    "EXPIRED",
  ]),
  submittedAt: z.iso.datetime().nullable(),
  reviewedAt: z.iso.datetime().nullable(),
  expiresAt: z.iso.datetime().nullable(),
  rejectionReason: z.string().nullable(),
  businessType: z.string().nullable(),
  registryName: z.string().nullable(),
  registryReference: z.string().nullable(),
  registryResult: z.string().nullable(),
  createdAt: z.iso.datetime(),
});

export const verificationListResponseSchema = z.object({
  items: z.array(verificationResponseSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export type VerificationListQuery = z.infer<typeof verificationListQuerySchema>;
export type VerificationListResponse = z.infer<
  typeof verificationListResponseSchema
>;
