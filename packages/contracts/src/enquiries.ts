import { z } from "zod";

export const ADMIN_VISIBLE_LISTING_CONSENT_VERSION = "listing-contact-consent-v2";

const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};

const enquiryResponseStatusSchema = z.enum(["NEW", "CONTACTED", "VIEWING_ARRANGED", "CLOSED", "SPAM"]);

export const enquiryCreateSchema = z.strictObject({
  customerName: z.string().trim().min(1).max(160),
  customerPhone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{7,14}$/, "Phone must use canonical E.164 format"),
  customerEmail: z.string().trim().email().max(320).optional(),
  message: z.string().trim().min(1).max(2_000).optional(),
  consent: z.literal(true),
  consentNoticeVersion: z.string().trim().min(1).max(80),
  marketingOptIn: z.boolean().default(false),
});

export const enquiryCreateResponseSchema = z.strictObject({
  id: z.uuid(),
  contactRevealedAt: z.iso.datetime(),
  seller: z.strictObject({
    name: z.string(),
    phone: z.string(),
    whatsappUrl: z.url(),
  }),
});

export const sellerEnquiryQuerySchema = z.strictObject(pagination);

const sellerEnquiryItemSchema = z.strictObject({
  id: z.uuid(),
  listing: z.strictObject({
    id: z.uuid(),
    slug: z.string(),
    title: z.string(),
  }),
  customerName: z.string(),
  customerPhone: z.string(),
  customerEmail: z.string().nullable(),
  message: z.string().nullable(),
  status: enquiryResponseStatusSchema,
  contactRevealedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
});

export const sellerEnquiryListResponseSchema = z.strictObject({
  items: z.array(sellerEnquiryItemSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export const adminEnquiryListResponseSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      listing: z.strictObject({ id: z.uuid(), slug: z.string(), title: z.string() }),
      customerName: z.string(),
      customerUserId: z.uuid().nullable(),
      seller: z.strictObject({
        id: z.uuid(),
        name: z.string().nullable(),
        username: z.string().nullable(),
        capabilities: z.array(z.enum(["OWNER", "DEALER"])),
      }),
      status: enquiryResponseStatusSchema,
      contactRevealedAt: z.iso.datetime().nullable(),
      createdAt: z.iso.datetime(),
    }),
  ),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export const sellerEnquiryIdSchema = z.strictObject({ id: z.uuid() });
export const sellerEnquiryStatusInputSchema = z.strictObject({
  status: z.enum(["CONTACTED", "VIEWING_ARRANGED", "CLOSED", "SPAM"]),
});
export const sellerEnquiryStatusResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["CONTACTED", "VIEWING_ARRANGED", "CLOSED", "SPAM"]),
  updatedAt: z.iso.datetime(),
});

export type EnquiryCreateInput = z.infer<typeof enquiryCreateSchema>;
export type EnquiryCreateResponse = z.infer<typeof enquiryCreateResponseSchema>;
export type SellerEnquiryQuery = z.infer<typeof sellerEnquiryQuerySchema>;
export type SellerEnquiryListResponse = z.infer<typeof sellerEnquiryListResponseSchema>;
export type AdminEnquiryListResponse = z.infer<typeof adminEnquiryListResponseSchema>;
export type SellerEnquiryStatusInput = z.infer<typeof sellerEnquiryStatusInputSchema>;
export type SellerEnquiryStatusResponse = z.infer<typeof sellerEnquiryStatusResponseSchema>;
