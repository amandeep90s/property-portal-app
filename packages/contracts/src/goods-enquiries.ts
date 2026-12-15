import { z } from "zod";
import { enquiryCreateSchema, sellerEnquiryQuerySchema } from "./enquiries.js";

export const goodsEnquiryCreateSchema = enquiryCreateSchema;
export const goodsEnquiryCreateResponseSchema = z.strictObject({
  id: z.uuid(),
  contactRevealedAt: z.iso.datetime(),
  seller: z.strictObject({
    name: z.string(),
    phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
  }),
});

export const sellerGoodsEnquiryQuerySchema = sellerEnquiryQuerySchema;
export const sellerGoodsEnquiryListResponseSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      listing: z.strictObject({ id: z.uuid(), title: z.string() }),
      customerName: z.string(),
      customerPhone: z.string(),
      customerEmail: z.string().nullable(),
      message: z.string().nullable(),
      status: z.enum(["NEW", "CONTACTED", "CLOSED", "SPAM"]),
      contactRevealedAt: z.iso.datetime(),
      createdAt: z.iso.datetime(),
    }),
  ),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});
export const sellerGoodsEnquiryStatusInputSchema = z.strictObject({
  status: z.enum(["CONTACTED", "CLOSED", "SPAM"]),
});
export const sellerGoodsEnquiryStatusResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["CONTACTED", "CLOSED", "SPAM"]),
  updatedAt: z.iso.datetime(),
});

export type GoodsEnquiryCreateInput = z.infer<typeof goodsEnquiryCreateSchema>;
export type GoodsEnquiryCreateResponse = z.infer<
  typeof goodsEnquiryCreateResponseSchema
>;
export type SellerGoodsEnquiryQuery = z.infer<
  typeof sellerGoodsEnquiryQuerySchema
>;
export type SellerGoodsEnquiryListResponse = z.infer<
  typeof sellerGoodsEnquiryListResponseSchema
>;
export type SellerGoodsEnquiryStatusInput = z.infer<
  typeof sellerGoodsEnquiryStatusInputSchema
>;
