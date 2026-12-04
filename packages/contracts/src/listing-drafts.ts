import { z } from "zod";

const purposeSchema = z.enum(["SALE", "RENT", "LEASE", "PG"]);
const areaUnitSchema = z.enum([
  "SQFT",
  "SQYD",
  "SQM",
  "MARLA",
  "KANAL",
  "ACRE",
]);
const areaBasisSchema = z.enum([
  "CARPET",
  "BUILT_UP",
  "SUPER_BUILT_UP",
  "PLOT",
  "UNSPECIFIED",
]);
const priceTypeSchema = z.enum([
  "TOTAL",
  "MONTHLY",
  "YEARLY",
  "PER_UNIT",
  "PER_BED_MONTH",
  "PER_ROOM_MONTH",
]);
const furnishingSchema = z.enum([
  "UNFURNISHED",
  "SEMI_FURNISHED",
  "FURNISHED",
  "NOT_APPLICABLE",
]);
const priceSchema = z
  .string()
  .refine(
    (value) =>
      /^(0|[1-9]\d{0,18})$/.test(value) &&
      BigInt(value) <= 9223372036854775807n,
    "Price must be a non-negative whole-INR amount within the database range",
  );
const areaSchema = z
  .string()
  .refine(
    (value) =>
      /^(0|[1-9]\d{0,11})(\.\d{1,2})?$/.test(value) && Number(value) > 0,
    "Area must be a positive decimal with at most two fractional digits",
  );
const locationFields = {
  countryCode: z.string().trim().length(2).toUpperCase(),
  stateCode: z.string().trim().min(1).max(12).toUpperCase(),
  cityName: z.string().trim().min(1).max(120),
};
const draftFields = z.strictObject({
  title: z.string().trim().min(1).max(240),
  description: z.string().trim().max(20_000),
  purpose: purposeSchema,
  propertyTypeId: z.uuid(),
  ...locationFields,
  localityId: z.uuid().nullable().optional(),
  address: z.string().trim().max(2_000).nullable().optional(),
  price: priceSchema.nullable().optional(),
  priceType: priceTypeSchema,
  negotiable: z.boolean().optional(),
  areaValue: areaSchema.nullable().optional(),
  areaUnit: areaUnitSchema.nullable().optional(),
  areaBasis: areaBasisSchema.optional(),
  bedrooms: z.number().int().min(0).max(2147483647).nullable().optional(),
  bathrooms: z.number().int().min(0).max(2147483647).nullable().optional(),
  furnishing: furnishingSchema.nullable().optional(),
});

export const listingDraftInputSchema = draftFields.refine(
  (value) => (value.areaValue == null) === (value.areaUnit == null),
  {
    message: "Area value and unit must be supplied or cleared together",
    path: ["areaValue"],
  },
);
export const listingDraftPatchSchema = draftFields
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one draft field is required",
  );
export const listingDraftIdSchema = z.strictObject({ id: z.uuid() });
const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};
export const listingDraftListQuerySchema = z.strictObject(pagination);
export const propertyTypeQuerySchema = z.strictObject({
  purpose: purposeSchema.optional(),
  ...pagination,
});
export const localityQuerySchema = z.strictObject({
  ...locationFields,
  ...pagination,
});

export const listingDraftResponseSchema = draftFields.extend({
  id: z.uuid(),
  slug: z.string(),
  status: z.literal("DRAFT"),
  countryName: z.string(),
  stateName: z.string(),
  localityId: z.uuid().nullable(),
  address: z.string().nullable(),
  price: priceSchema.nullable(),
  negotiable: z.boolean(),
  areaValue: areaSchema.nullable(),
  areaUnit: areaUnitSchema.nullable(),
  areaBasis: areaBasisSchema,
  bedrooms: z.number().int().nullable(),
  bathrooms: z.number().int().nullable(),
  furnishing: furnishingSchema.nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const listingDraftListResponseSchema = z.object({
  items: z.array(listingDraftResponseSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  hasMore: z.boolean(),
});
export const propertyTypeListResponseSchema = z.object({
  items: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      slug: z.string(),
      purposes: z.array(purposeSchema),
    }),
  ),
  page: z.number().int(),
  pageSize: z.number().int(),
  hasMore: z.boolean(),
});
export const localityListResponseSchema = z.object({
  items: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      slug: z.string(),
      aliases: z.array(z.string()),
      postalCode: z.string().nullable(),
    }),
  ),
  page: z.number().int(),
  pageSize: z.number().int(),
  hasMore: z.boolean(),
});

export type ListingDraftInput = z.infer<typeof listingDraftInputSchema>;
export type ListingDraftPatch = z.infer<typeof listingDraftPatchSchema>;
export type ListingDraftId = z.infer<typeof listingDraftIdSchema>;
export type ListingDraftListQuery = z.infer<typeof listingDraftListQuerySchema>;
export type PropertyTypeQuery = z.infer<typeof propertyTypeQuerySchema>;
export type LocalityQuery = z.infer<typeof localityQuerySchema>;
export type ListingDraftResponse = z.infer<typeof listingDraftResponseSchema>;
export type ListingDraftListResponse = z.infer<
  typeof listingDraftListResponseSchema
>;
export type PropertyTypeListResponse = z.infer<
  typeof propertyTypeListResponseSchema
>;
export type LocalityListResponse = z.infer<typeof localityListResponseSchema>;
