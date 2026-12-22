import { z } from "zod";

export const phoneVerificationRequestSchema = z.object({
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
  whatsappOptIn: z.literal(true),
});

export const phoneVerificationConfirmSchema = z.object({
  requestId: z.uuid(),
  code: z.string().regex(/^\d{6}$/),
});

export const phoneVerificationRequestResponseSchema = z.object({
  requestId: z.uuid(),
  expiresAt: z.iso.datetime(),
});

export type PhoneVerificationRequest = z.infer<typeof phoneVerificationRequestSchema>;
export type PhoneVerificationConfirm = z.infer<typeof phoneVerificationConfirmSchema>;
export type PhoneVerificationRequestResponse = z.infer<typeof phoneVerificationRequestResponseSchema>;

export const phoneVerificationStatusSchema = z.enum(["NOT_SUBMITTED", "PENDING", "VERIFIED", "REJECTED"]);

export const phoneVerificationRequestStatusSchema = z.enum(["PENDING", "VERIFIED", "REJECTED", "CANCELLED"]);

export const phoneVerificationProviderSchema = z.enum(["MANUAL", "FIREBASE", "WHATSAPP"]);

const INDIAN_MOBILE_DIGITS_REGEX = /^[6-9]\d{9}$/;

export function normalizeIndianMobileNumber(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s()-]/g, "");
  if (!cleaned) return null;

  let digits = cleaned;
  if (digits.startsWith("+91")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }

  if (!INDIAN_MOBILE_DIGITS_REGEX.test(digits)) {
    return null;
  }

  return `+91${digits}`;
}

export const submitManualPhoneVerificationSchema = z.strictObject({
  phoneNumber: z
    .string()
    .trim()
    .min(10)
    .max(20)
    .refine((value) => normalizeIndianMobileNumber(value) !== null, {
      message: "Enter a valid 10-digit Indian mobile number.",
    }),
});

export const phoneVerificationHistoryQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const phoneVerificationHistoryItemSchema = z.strictObject({
  id: z.uuid(),
  phoneNumber: z.string(),
  phoneNumberNormalized: z.string(),
  provider: phoneVerificationProviderSchema,
  status: phoneVerificationRequestStatusSchema,
  rejectionReason: z.string().nullable(),
  reviewedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const phoneVerificationStatusResponseSchema = z.strictObject({
  phoneNumber: z.string().nullable(),
  phoneNumberNormalized: z.string().nullable(),
  status: phoneVerificationStatusSchema,
  provider: phoneVerificationProviderSchema.nullable(),
  submittedAt: z.iso.datetime().nullable(),
  verifiedAt: z.iso.datetime().nullable(),
  updatedAt: z.iso.datetime().nullable(),
  rejectionReason: z.string().nullable(),
  activeRequestId: z.uuid().nullable(),
  canSubmit: z.boolean(),
  canCancel: z.boolean(),
});

export const phoneVerificationHistoryResponseSchema = z.strictObject({
  items: z.array(phoneVerificationHistoryItemSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  hasMore: z.boolean(),
});

export const phoneVerificationCancelResponseSchema = z.strictObject({
  id: z.uuid(),
  status: phoneVerificationRequestStatusSchema,
  userStatus: phoneVerificationStatusSchema,
});

export type PhoneVerificationStatus = z.infer<typeof phoneVerificationStatusSchema>;
export type PhoneVerificationRequestStatus = z.infer<typeof phoneVerificationRequestStatusSchema>;
export type PhoneVerificationProvider = z.infer<typeof phoneVerificationProviderSchema>;
export type SubmitManualPhoneVerification = z.infer<typeof submitManualPhoneVerificationSchema>;
export type PhoneVerificationHistoryQuery = z.infer<typeof phoneVerificationHistoryQuerySchema>;
export type PhoneVerificationHistoryItem = z.infer<typeof phoneVerificationHistoryItemSchema>;
export type PhoneVerificationStatusResponse = z.infer<typeof phoneVerificationStatusResponseSchema>;
export type PhoneVerificationHistoryResponse = z.infer<typeof phoneVerificationHistoryResponseSchema>;
export type PhoneVerificationCancelResponse = z.infer<typeof phoneVerificationCancelResponseSchema>;
