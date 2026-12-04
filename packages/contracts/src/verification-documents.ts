import { z } from "zod";

export const verificationDraftSchema = z.object({
  verificationType: z.enum([
    "IDENTITY",
    "DEALER_BUSINESS",
    "RERA_AGENT_REGISTRATION",
  ]),
});

export const verificationDocumentUploadSchema = z.object({
  documentType: z.enum([
    "PAN",
    "VOTER_ID",
    "DRIVING_LICENCE",
    "PASSPORT",
    "BUSINESS_REGISTRATION",
    "RERA_CERTIFICATE",
  ]),
});

export const verificationDocumentParamsSchema = z.object({
  id: z.uuid(),
  documentId: z.uuid(),
});

export const verificationDraftResponseSchema = verificationDraftSchema.extend({
  id: z.uuid(),
  status: z.literal("NOT_SUBMITTED"),
});

export const verificationDocumentUploadResponseSchema = z.object({
  id: z.uuid(),
});

export const verificationSubmissionResponseSchema = z.object({
  id: z.uuid(),
  status: z.literal("PENDING"),
  submittedAt: z.iso.datetime(),
});

export const verificationDocumentListResponseSchema = z.object({
  items: z.array(
    verificationDocumentUploadSchema.extend({
      id: z.uuid(),
      mimeType: z.string().min(1),
      fileSize: z.number().int().positive(),
      uploadedAt: z.iso.datetime(),
    }),
  ),
});

export const verificationDocumentAccessResponseSchema = z.object({
  url: z.url(),
  expiresInSeconds: z.number().int().positive(),
});

export type VerificationDraft = z.infer<typeof verificationDraftSchema>;
export type VerificationDocumentUpload = z.infer<
  typeof verificationDocumentUploadSchema
>;
export type VerificationDocumentParams = z.infer<
  typeof verificationDocumentParamsSchema
>;
export type VerificationSubmissionResponse = z.infer<
  typeof verificationSubmissionResponseSchema
>;
