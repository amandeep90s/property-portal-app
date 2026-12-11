import { z } from "zod";
import { isWholeInrAmount } from "./whole-inr.js";

export const goodsCategorySchema = z.enum([
  "CARS",
  "MOTORCYCLES_SCOOTERS",
  "TRACTORS",
  "FURNITURE",
  "APPLIANCES",
  "ELECTRONICS",
  "TOOLS",
]);

const shortText = z.string().trim().min(1).max(120);
const vehicleAttributes = z.strictObject({
  make: shortText.optional(),
  model: shortText.optional(),
  year: z.number().int().min(1886).max(9999).optional(),
  mileageKm: z.number().int().safe().min(0).optional(),
  powerType: shortText.optional(),
});
const furnitureAttributes = z.strictObject({
  brand: shortText.optional(),
  dimensions: shortText.optional(),
});
const equipmentAttributes = z.strictObject({
  brand: shortText.optional(),
  workingCondition: shortText.optional(),
});

export const goodsCategoryDetailsSchema = z.discriminatedUnion("category", [
  z.strictObject({
    category: z.literal("CARS"),
    schemaVersion: z.literal(1),
    attributes: vehicleAttributes,
  }),
  z.strictObject({
    category: z.literal("MOTORCYCLES_SCOOTERS"),
    schemaVersion: z.literal(1),
    attributes: vehicleAttributes,
  }),
  z.strictObject({
    category: z.literal("TRACTORS"),
    schemaVersion: z.literal(1),
    attributes: vehicleAttributes,
  }),
  z.strictObject({
    category: z.literal("FURNITURE"),
    schemaVersion: z.literal(1),
    attributes: furnitureAttributes,
  }),
  z.strictObject({
    category: z.literal("APPLIANCES"),
    schemaVersion: z.literal(1),
    attributes: equipmentAttributes,
  }),
  z.strictObject({
    category: z.literal("ELECTRONICS"),
    schemaVersion: z.literal(1),
    attributes: equipmentAttributes,
  }),
  z.strictObject({
    category: z.literal("TOOLS"),
    schemaVersion: z.literal(1),
    attributes: equipmentAttributes,
  }),
]);

const wholeInrSchema = z
  .string()
  .refine(
    isWholeInrAmount,
    "Amount must be a non-negative whole-INR amount within the database range",
  );

export const goodsOfferSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("SALE"), askingPriceInr: wholeInrSchema }),
  z.strictObject({
    type: z.literal("RENT"),
    priceInr: wholeInrSchema,
    period: z.enum(["DAY", "WEEK", "MONTH"]),
    depositInr: wholeInrSchema.optional(),
  }),
]);

export const goodsCategoryListResponseSchema = z.array(
  z.strictObject({
    code: goodsCategorySchema,
    schemaVersion: z.literal(1),
  }),
);

const goodsDraftFields = z.strictObject({
  title: z.string().trim().min(1).max(240),
  description: z.string().trim().max(20_000),
  condition: z.string().trim().min(1).max(120),
  categoryDetails: goodsCategoryDetailsSchema,
  offer: goodsOfferSchema,
  countryCode: z.string().trim().length(2).toUpperCase(),
  stateCode: z.string().trim().min(1).max(12).toUpperCase(),
  cityName: z.string().trim().min(1).max(120),
  localityId: z.uuid().nullable().optional(),
  availability: z.string().trim().min(1).max(500).nullable().optional(),
});

export const goodsDraftInputSchema = goodsDraftFields;
export const goodsDraftPatchSchema = goodsDraftFields
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one field is required",
  );
export const goodsDraftIdSchema = z.strictObject({ id: z.uuid() });
export const goodsDraftListQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export const goodsDraftResponseSchema = goodsDraftFields.extend({
  id: z.uuid(),
  status: z.literal("DRAFT"),
  countryName: z.string(),
  stateName: z.string(),
  localityId: z.uuid().nullable(),
  availability: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const goodsDraftListResponseSchema = z.strictObject({
  items: z.array(goodsDraftResponseSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export type GoodsCategory = z.infer<typeof goodsCategorySchema>;
export type GoodsCategoryDetails = z.infer<typeof goodsCategoryDetailsSchema>;
export type GoodsOffer = z.infer<typeof goodsOfferSchema>;
export type GoodsCategoryListResponse = z.infer<
  typeof goodsCategoryListResponseSchema
>;
export type GoodsDraftInput = z.infer<typeof goodsDraftInputSchema>;
export type GoodsDraftPatch = z.infer<typeof goodsDraftPatchSchema>;
export type GoodsDraftListQuery = z.infer<typeof goodsDraftListQuerySchema>;
export type GoodsDraftResponse = z.infer<typeof goodsDraftResponseSchema>;
