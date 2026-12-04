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

export type PhoneVerificationRequest = z.infer<
  typeof phoneVerificationRequestSchema
>;
export type PhoneVerificationConfirm = z.infer<
  typeof phoneVerificationConfirmSchema
>;
export type PhoneVerificationRequestResponse = z.infer<
  typeof phoneVerificationRequestResponseSchema
>;
