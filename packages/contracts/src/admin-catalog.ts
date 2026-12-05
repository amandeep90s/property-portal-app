import { z } from "zod";

const slug = z
  .string()
  .trim()
  .min(1)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const purpose = z.enum(["SALE", "RENT", "LEASE", "PG"]);
const purposes = z
  .array(purpose)
  .min(1)
  .max(4)
  .refine(
    (values) => new Set(values).size === values.length,
    "Purposes must be unique",
  );
const propertyTypeFields = z.strictObject({
  name: z.string().trim().min(1).max(120),
  sortOrder: z.number().int().min(0).max(2147483647),
  isActive: z.boolean(),
  purposes,
});
export const adminPropertyTypeCreateSchema = propertyTypeFields.extend({
  slug: slug.max(120),
});
export const adminPropertyTypePatchSchema = propertyTypeFields
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one field is required",
  );

const localityFields = z.strictObject({
  name: z.string().trim().min(1).max(160),
  aliases: z.array(z.string().trim().min(1).max(160)).max(30),
  postalCode: z.string().trim().min(1).max(20).nullable(),
  isActive: z.boolean(),
});
export const adminLocalityCreateSchema = localityFields.extend({
  slug: slug.max(180),
  countryCode: z.string().trim().length(2).toUpperCase(),
  stateCode: z.string().trim().min(1).max(12).toUpperCase(),
  cityName: z.string().trim().min(1).max(120),
});
export const adminLocalityPatchSchema = localityFields
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one field is required",
  );

export const adminCatalogIdSchema = z.strictObject({ id: z.uuid() });
export const adminCatalogQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export const adminPropertyTypeResponseSchema = propertyTypeFields.extend({
  id: z.uuid(),
  name: z.string(),
  slug: z.string(),
  sortOrder: z.number().int(),
  purposes: z.array(purpose),
});
export const adminLocalityResponseSchema = localityFields.extend({
  id: z.uuid(),
  name: z.string(),
  slug: z.string(),
  aliases: z.array(z.string()),
  postalCode: z.string().nullable(),
  countryCode: z.string(),
  stateCode: z.string(),
  cityName: z.string(),
});
const pageFields = {
  page: z.number().int(),
  pageSize: z.number().int(),
  hasMore: z.boolean(),
};
export const adminPropertyTypeListResponseSchema = z.object({
  items: z.array(adminPropertyTypeResponseSchema),
  ...pageFields,
});
export const adminLocalityListResponseSchema = z.object({
  items: z.array(adminLocalityResponseSchema),
  ...pageFields,
});

export type AdminPropertyTypeCreate = z.infer<
  typeof adminPropertyTypeCreateSchema
>;
export type AdminPropertyTypePatch = z.infer<
  typeof adminPropertyTypePatchSchema
>;
export type AdminPropertyTypeResponse = z.infer<
  typeof adminPropertyTypeResponseSchema
>;
export type AdminLocalityCreate = z.infer<typeof adminLocalityCreateSchema>;
export type AdminLocalityPatch = z.infer<typeof adminLocalityPatchSchema>;
export type AdminLocalityResponse = z.infer<typeof adminLocalityResponseSchema>;
export type AdminCatalogId = z.infer<typeof adminCatalogIdSchema>;
export type AdminCatalogQuery = z.infer<typeof adminCatalogQuerySchema>;
