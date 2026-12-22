import { z } from "zod";
import {
  phoneVerificationHistoryItemSchema,
  phoneVerificationProviderSchema,
  phoneVerificationRequestStatusSchema,
  phoneVerificationStatusSchema,
} from "./phone-verification.js";

export const adminPhoneVerificationIdSchema = z.strictObject({
  id: z.uuid(),
});

export const adminPhoneVerificationQuerySchema = z.strictObject({
  status: phoneVerificationRequestStatusSchema.optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const adminPhoneVerificationRejectSchema = z.strictObject({
  reason: z.string().trim().min(3).max(500),
});

export const adminPhoneVerificationAccountTypeSchema = z.enum(["CUSTOMER", "OWNER", "DEALER", "SERVICE_PROVIDER"]);

export const adminPhoneVerificationListItemSchema = z.strictObject({
  id: z.uuid(),
  userId: z.uuid(),
  userName: z.string().nullable(),
  userEmail: z.string().nullable(),
  accountTypes: z.array(adminPhoneVerificationAccountTypeSchema),
  phoneNumber: z.string(),
  phoneNumberNormalized: z.string(),
  provider: phoneVerificationProviderSchema,
  status: phoneVerificationRequestStatusSchema,
  previousStatus: phoneVerificationStatusSchema,
  rejectionReason: z.string().nullable(),
  reviewedByEmail: z.string().nullable(),
  reviewedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const adminPhoneVerificationListResponseSchema = z.strictObject({
  items: z.array(adminPhoneVerificationListItemSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  hasMore: z.boolean(),
});

export const adminPhoneVerificationDetailResponseSchema = adminPhoneVerificationListItemSchema.extend({
  history: z.array(phoneVerificationHistoryItemSchema),
});

export const adminPhoneVerificationDecisionResponseSchema = z.strictObject({
  id: z.uuid(),
  status: phoneVerificationRequestStatusSchema,
  reviewedAt: z.iso.datetime(),
  rejectionReason: z.string().nullable(),
});

export type AdminPhoneVerificationId = z.infer<typeof adminPhoneVerificationIdSchema>;
export type AdminPhoneVerificationQuery = z.infer<typeof adminPhoneVerificationQuerySchema>;
export type AdminPhoneVerificationReject = z.infer<typeof adminPhoneVerificationRejectSchema>;
export type AdminPhoneVerificationListItem = z.infer<typeof adminPhoneVerificationListItemSchema>;
export type AdminPhoneVerificationListResponse = z.infer<typeof adminPhoneVerificationListResponseSchema>;
export type AdminPhoneVerificationDetailResponse = z.infer<typeof adminPhoneVerificationDetailResponseSchema>;
export type AdminPhoneVerificationDecisionResponse = z.infer<typeof adminPhoneVerificationDecisionResponseSchema>;
