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
  .refine(isWholeInrAmount, "Amount must be a non-negative whole-INR amount within the database range");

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
  .refine((value) => Object.keys(value).length > 0, "At least one field is required");
export const goodsDraftIdSchema = z.strictObject({ id: z.uuid() });
export const goodsImageListResponseSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      sortOrder: z.number().int().nonnegative(),
      isCover: z.boolean(),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
      url: z.url(),
      expiresInSeconds: z.number().int().positive(),
    }),
  ),
});
export const goodsImageUploadResponseSchema = z.strictObject({ id: z.uuid() });
export const goodsImageParamsSchema = z.strictObject({ id: z.uuid(), imageId: z.uuid() });
export const goodsDraftListQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  q: z.string().trim().max(120).optional(),
  sort: z
    .enum(["UPDATED_DESC", "UPDATED_ASC", "TITLE_ASC", "TITLE_DESC", "PRICE_ASC", "PRICE_DESC"])
    .default("UPDATED_DESC"),
});
export const goodsDraftResponseSchema = goodsDraftFields.extend({
  id: z.uuid(),
  status: z.literal("DRAFT"),
  countryName: z.string(),
  stateName: z.string(),
  localityId: z.uuid().nullable(),
  availability: z.string().nullable(),
  coverImage: z.strictObject({ url: z.url(), expiresInSeconds: z.number().int().positive() }).nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const goodsDraftListResponseSchema = z.strictObject({
  items: z.array(goodsDraftResponseSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
  total: z.number().int().nonnegative(),
});
export const goodsSubmitResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.literal("PENDING_REVIEW"),
  submittedAt: z.iso.datetime(),
});

export const sellerGoodsReviewQuerySchema = goodsDraftListQuerySchema;
export const sellerGoodsReviewListResponseSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      title: z.string(),
      categoryDetails: goodsCategoryDetailsSchema,
      offer: goodsOfferSchema,
      cityName: z.string(),
      stateName: z.string(),
      status: z.enum(["PENDING_REVIEW", "UNDER_REVIEW", "PUBLISHED", "REJECTED"]),
      moderationReason: z.string().nullable(),
      updatedAt: z.iso.datetime(),
      coverImage: z.strictObject({ url: z.url(), expiresInSeconds: z.number().int().positive() }).nullable(),
    }),
  ),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
  total: z.number().int().nonnegative(),
});
export const sellerGoodsReturnToDraftResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.literal("DRAFT"),
  updatedAt: z.iso.datetime(),
});

export const sellerGoodsLifecycleQuerySchema = goodsDraftListQuerySchema;
export const sellerGoodsLifecycleActionSchema = z.strictObject({
  action: z.enum(["PAUSE", "CONFIRM_AVAILABLE", "MARK_SOLD", "MARK_RENTED", "RENEW"]),
});
export const sellerGoodsLifecycleListResponseSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      id: z.uuid(),
      title: z.string(),
      categoryDetails: goodsCategoryDetailsSchema,
      offer: goodsOfferSchema,
      cityName: z.string(),
      stateName: z.string(),
      status: z.enum(["PUBLISHED", "PAUSED", "SOLD", "RENTED", "EXPIRED"]),
      expiresAt: z.iso.datetime().nullable(),
      updatedAt: z.iso.datetime(),
      coverImage: z.strictObject({ url: z.url(), expiresInSeconds: z.number().int().positive() }).nullable(),
    }),
  ),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
  total: z.number().int().nonnegative(),
});
export const sellerGoodsLifecycleResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["DRAFT", "PUBLISHED", "PAUSED", "SOLD", "RENTED"]),
  updatedAt: z.iso.datetime(),
});

const goodsPagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};

const goodsVehicleCategories = ["CARS", "MOTORCYCLES_SCOOTERS", "TRACTORS"] as const;

export const goodsPublicListQuerySchema = z
  .strictObject({
    ...goodsPagination,
    q: shortText.optional(),
    category: goodsCategorySchema.optional(),
    offerType: z.enum(["SALE", "RENT"]).optional(),
    rentalPeriod: z.enum(["DAY", "WEEK", "MONTH"]).optional(),
    condition: shortText.optional(),
    stateCode: z.string().trim().min(1).max(12).toUpperCase().optional(),
    cityName: z.string().trim().min(1).max(120).optional(),
    minPriceInr: wholeInrSchema.optional(),
    maxPriceInr: wholeInrSchema.optional(),
    makeOrBrand: shortText.optional(),
    model: shortText.optional(),
    powerType: shortText.optional(),
    minYear: z.coerce.number().int().min(1886).max(9999).optional(),
    maxYear: z.coerce.number().int().min(1886).max(9999).optional(),
    maxMileageKm: z
      .union([z.number(), z.string().regex(/^\d+$/)])
      .pipe(z.coerce.number<string | number>().int().safe().min(0))
      .optional(),
    sort: z.enum(["NEWEST", "PRICE_ASC", "PRICE_DESC"]).default("NEWEST"),
  })
  .superRefine((query, context) => {
    if (
      query.minPriceInr !== undefined &&
      query.maxPriceInr !== undefined &&
      isWholeInrAmount(query.minPriceInr) &&
      isWholeInrAmount(query.maxPriceInr) &&
      BigInt(query.minPriceInr) > BigInt(query.maxPriceInr)
    ) {
      context.addIssue({
        code: "custom",
        path: ["maxPriceInr"],
        message: "Maximum price must not be less than minimum price",
      });
    }
    if (query.minYear !== undefined && query.maxYear !== undefined && query.minYear > query.maxYear) {
      context.addIssue({
        code: "custom",
        path: ["maxYear"],
        message: "Maximum year must not be less than minimum year",
      });
    }
    if (
      (query.model !== undefined ||
        query.powerType !== undefined ||
        query.minYear !== undefined ||
        query.maxYear !== undefined ||
        query.maxMileageKm !== undefined) &&
      query.category !== undefined &&
      !goodsVehicleCategories.some((category) => category === query.category)
    ) {
      context.addIssue({
        code: "custom",
        path: ["category"],
        message: "Vehicle filters apply only to vehicle categories",
      });
    }
    if (query.rentalPeriod !== undefined && query.offerType === "SALE") {
      context.addIssue({
        code: "custom",
        path: ["rentalPeriod"],
        message: "Rental period applies only to rental offers",
      });
    }
  });

const goodsPublicSellerSchema = z.strictObject({
  username: z.string(),
  fullName: z.string(),
  role: z.enum(["OWNER", "DEALER"]),
});

export const goodsPublicResponseSchema = z.strictObject({
  id: z.uuid(),
  title: z.string(),
  description: z.string(),
  condition: z.string(),
  categoryDetails: goodsCategoryDetailsSchema,
  offer: goodsOfferSchema,
  countryCode: z.string(),
  countryName: z.string(),
  stateCode: z.string(),
  stateName: z.string(),
  cityName: z.string(),
  localityId: z.uuid().nullable(),
  availability: z.string().nullable(),
  seller: goodsPublicSellerSchema,
  coverImage: z.strictObject({ url: z.url(), expiresInSeconds: z.number().int().positive() }).nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const goodsPublicListResponseSchema = z.strictObject({
  items: z.array(goodsPublicResponseSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
  total: z.number().int().nonnegative(),
});

export const adminGoodsQuerySchema = z.strictObject(goodsPagination);
export const adminGoodsDecisionSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("PUBLISHED") }),
  z.strictObject({
    status: z.literal("REJECTED"),
    reason: z.string().trim().min(1).max(2_000),
  }),
]);
export const adminGoodsQueueResponseSchema = z.strictObject({
  items: z.array(
    goodsPublicResponseSchema.extend({
      status: z.enum(["PENDING_REVIEW", "UNDER_REVIEW"]),
    }),
  ),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});
export const adminGoodsDecisionResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["PUBLISHED", "REJECTED"]),
  updatedAt: z.iso.datetime(),
});

const goodsDuplicateListingSchema = z.strictObject({
  id: z.uuid(),
  title: z.string(),
  description: z.string(),
  condition: z.string(),
  categoryDetails: goodsCategoryDetailsSchema,
  offer: goodsOfferSchema,
  cityName: z.string(),
  stateName: z.string(),
  status: z.enum(["PENDING_REVIEW", "UNDER_REVIEW", "PUBLISHED", "PAUSED"]),
  revision: z.number().int().nonnegative(),
  updatedAt: z.iso.datetime(),
});

export const adminGoodsDuplicateQuerySchema = z.strictObject(goodsPagination);
export const adminGoodsDuplicateListResponseSchema = z.strictObject({
  items: z.array(
    z.strictObject({
      source: goodsDuplicateListingSchema,
      candidate: goodsDuplicateListingSchema,
      sameSeller: z.boolean(),
    }),
  ),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});
export const adminGoodsDuplicateDecisionSchema = z
  .strictObject({
    sourceId: z.uuid(),
    candidateId: z.uuid(),
    sourceUpdatedAt: z.iso.datetime(),
    candidateUpdatedAt: z.iso.datetime(),
    sourceRevision: z.number().int().nonnegative(),
    candidateRevision: z.number().int().nonnegative(),
    outcome: z.enum(["SAME_ITEM", "DIFFERENT_ITEMS"]),
    reason: z.string().trim().min(1).max(2000),
  })
  .refine((value) => value.sourceId !== value.candidateId, {
    path: ["candidateId"],
    message: "A listing cannot be compared with itself",
  });
export const adminGoodsDuplicateDecisionResponseSchema = z.strictObject({
  id: z.uuid(),
});

export type GoodsCategory = z.infer<typeof goodsCategorySchema>;
export type GoodsCategoryDetails = z.infer<typeof goodsCategoryDetailsSchema>;
export type GoodsOffer = z.infer<typeof goodsOfferSchema>;
export type GoodsCategoryListResponse = z.infer<typeof goodsCategoryListResponseSchema>;
export type GoodsDraftInput = z.infer<typeof goodsDraftInputSchema>;
export type GoodsDraftPatch = z.infer<typeof goodsDraftPatchSchema>;
export type GoodsDraftListQuery = z.infer<typeof goodsDraftListQuerySchema>;
export type GoodsImageListResponse = z.infer<typeof goodsImageListResponseSchema>;
export type GoodsDraftResponse = z.infer<typeof goodsDraftResponseSchema>;
export type GoodsSubmitResponse = z.infer<typeof goodsSubmitResponseSchema>;
export type SellerGoodsReviewQuery = z.infer<typeof sellerGoodsReviewQuerySchema>;
export type SellerGoodsReviewListResponse = z.infer<typeof sellerGoodsReviewListResponseSchema>;
export type SellerGoodsLifecycleAction = z.infer<typeof sellerGoodsLifecycleActionSchema>;
export type SellerGoodsLifecycleQuery = z.infer<typeof sellerGoodsLifecycleQuerySchema>;
export type GoodsPublicListQuery = z.infer<typeof goodsPublicListQuerySchema>;
export type GoodsPublicResponse = z.infer<typeof goodsPublicResponseSchema>;
export type GoodsPublicListResponse = z.infer<typeof goodsPublicListResponseSchema>;
export type AdminGoodsQuery = z.infer<typeof adminGoodsQuerySchema>;
export type AdminGoodsDecision = z.infer<typeof adminGoodsDecisionSchema>;
export type AdminGoodsQueueResponse = z.infer<typeof adminGoodsQueueResponseSchema>;
export type AdminGoodsDuplicateQuery = z.infer<typeof adminGoodsDuplicateQuerySchema>;
export type AdminGoodsDuplicateDecision = z.infer<typeof adminGoodsDuplicateDecisionSchema>;
export type AdminGoodsDuplicateListResponse = z.infer<typeof adminGoodsDuplicateListResponseSchema>;
