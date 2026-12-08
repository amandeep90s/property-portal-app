import { z } from "zod";

const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};

export const serviceEnquiryCreateSchema = z.strictObject({
  message: z.string().trim().min(1).max(2_000).optional(),
  consent: z.literal(true),
  consentNoticeVersion: z.string().trim().min(1).max(80),
});

export const serviceEnquiryIdSchema = z.strictObject({
  id: z.uuid(),
});

export const serviceEnquiryResponseSchema = z.strictObject({
  id: z.uuid(),
  serviceId: z.uuid(),
  createdAt: z.iso.datetime(),
});

export const providerServiceEnquiryQuerySchema = z.strictObject(pagination);

export const providerServiceEnquiryListResponseSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      serviceId: z.uuid(),
      serviceTitle: z.string(),
      customerName: z.string(),
      customerEmail: z.string().email().nullable(),
      customerPhone: z
        .string()
        .regex(/^\+[1-9]\d{7,14}$/)
        .nullable(),
      message: z.string().nullable(),
      createdAt: z.iso.datetime(),
    }),
  ),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export type ServiceEnquiryCreateInput = z.infer<
  typeof serviceEnquiryCreateSchema
>;
export type ServiceEnquiryResponse = z.infer<
  typeof serviceEnquiryResponseSchema
>;
export type ProviderServiceEnquiryQuery = z.infer<
  typeof providerServiceEnquiryQuerySchema
>;
export type ProviderServiceEnquiryListResponse = z.infer<
  typeof providerServiceEnquiryListResponseSchema
>;
