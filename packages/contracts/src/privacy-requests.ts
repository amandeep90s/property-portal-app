import { z } from "zod";

export const privacyRequestTypeSchema = z.enum(["ACCESS", "CORRECTION", "DELETION", "CONSENT_WITHDRAWAL", "GRIEVANCE"]);

export const privacyRequestStatusSchema = z.enum(["OPEN", "IN_REVIEW", "COMPLETED", "REJECTED"]);

export const privacyRequestIdSchema = z.strictObject({ id: z.uuid() });

export const privacyRequestCreateSchema = z.strictObject({
  requestType: privacyRequestTypeSchema,
  details: z.string().trim().max(2000).optional(),
});

export const privacyRequestListQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const privacyRequestResponseSchema = z.strictObject({
  id: z.uuid(),
  requestType: privacyRequestTypeSchema,
  details: z.string().nullable(),
  status: privacyRequestStatusSchema,
  statusReason: z.string().nullable(),
  createdAt: z.iso.datetime(),
  resolvedAt: z.iso.datetime().nullable(),
});

export const privacyRequestListResponseSchema = z.strictObject({
  items: z.array(privacyRequestResponseSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  hasMore: z.boolean(),
});

export const adminPrivacyRequestQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  status: privacyRequestStatusSchema.optional(),
});

export const adminPrivacyRequestResponseSchema = privacyRequestResponseSchema.extend({
  userId: z.uuid().nullable(),
});

export const adminPrivacyRequestListResponseSchema = z.strictObject({
  items: z.array(adminPrivacyRequestResponseSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  hasMore: z.boolean(),
});

export const adminPrivacyRequestPatchSchema = z.strictObject({
  status: z.enum(["IN_REVIEW", "COMPLETED", "REJECTED"]),
  reason: z.string().trim().min(1).max(500),
});

export const adminPrivacyRequestPatchResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["IN_REVIEW", "COMPLETED", "REJECTED"]),
  statusReason: z.string().nullable(),
  resolvedAt: z.iso.datetime().nullable(),
});

export type PrivacyRequestCreate = z.infer<typeof privacyRequestCreateSchema>;
export type PrivacyRequestId = z.infer<typeof privacyRequestIdSchema>;
export type PrivacyRequestListQuery = z.infer<typeof privacyRequestListQuerySchema>;
export type PrivacyRequestResponse = z.infer<typeof privacyRequestResponseSchema>;
export type PrivacyRequestListResponse = z.infer<typeof privacyRequestListResponseSchema>;
export type AdminPrivacyRequestQuery = z.infer<typeof adminPrivacyRequestQuerySchema>;
export type AdminPrivacyRequestListResponse = z.infer<typeof adminPrivacyRequestListResponseSchema>;
export type AdminPrivacyRequestPatch = z.infer<typeof adminPrivacyRequestPatchSchema>;
export type AdminPrivacyRequestPatchResponse = z.infer<typeof adminPrivacyRequestPatchResponseSchema>;
