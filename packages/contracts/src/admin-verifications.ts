import { z } from "zod";
import { verificationListQuerySchema } from "./verifications.js";

export const adminVerificationQueueQuerySchema = verificationListQuerySchema;
export const adminVerificationIdSchema = z.object({ id: z.uuid() });
export const adminVerificationRejectSchema = z.object({
  reason: z.string().trim().min(1).max(500),
});
export const adminVerificationActionSchema = adminVerificationIdSchema.extend({
  decision: z.enum(["start-review", "approve", "reject"]),
  reason: z.unknown().optional(),
});

const locationSchema = z.object({
  countryCode: z.string(),
  stateCode: z.string(),
  cityName: z.string(),
});

export const adminVerificationQueueResponseSchema = z.object({
  items: z.array(
    z.object({
      id: z.uuid(),
      userId: z.uuid(),
      userName: z.string().nullable(),
      username: z.string().nullable(),
      capabilities: z.array(z.enum(["OWNER", "DEALER", "SERVICE_PROVIDER"])),
      verificationType: z.enum(["IDENTITY", "DEALER_BUSINESS", "RERA_AGENT_REGISTRATION"]),
      status: z.enum(["PENDING", "UNDER_REVIEW"]),
      location: locationSchema.nullable(),
      submittedAt: z.iso.datetime().nullable(),
      createdAt: z.iso.datetime(),
    }),
  ),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export const adminVerificationDecisionResponseSchema = z.object({
  id: z.uuid(),
  status: z.enum(["UNDER_REVIEW", "REJECTED", "VERIFIED"]),
  reviewedAt: z.iso.datetime().nullable(),
});

export type AdminVerificationQueueQuery = z.infer<typeof adminVerificationQueueQuerySchema>;
export type AdminVerificationId = z.infer<typeof adminVerificationIdSchema>;
export type AdminVerificationReject = z.infer<typeof adminVerificationRejectSchema>;
export type AdminVerificationQueueResponse = z.infer<typeof adminVerificationQueueResponseSchema>;
export type AdminVerificationDecisionResponse = z.infer<typeof adminVerificationDecisionResponseSchema>;
