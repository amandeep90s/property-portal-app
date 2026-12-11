import { z } from "zod";

const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};

const servicePriceTypeSchema = z.enum([
  "FIXED",
  "STARTING_AT",
  "QUOTE",
  "HOURLY",
  "DAILY",
]);

export const serviceAreaSchema = z.strictObject({
  localityIds: z
    .array(z.uuid())
    .min(1)
    .max(50)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      "Localities must be unique",
    ),
});

export const serviceIdSchema = z.strictObject({ id: z.uuid() });

const serviceFields = {
  categoryId: z.uuid(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(5_000),
  priceType: servicePriceTypeSchema,
  startingPrice: z.number().int().safe().min(0).nullable(),
  serviceArea: serviceAreaSchema,
};

export const serviceCreateSchema = z
  .strictObject({
    ...serviceFields,
    startingPrice: serviceFields.startingPrice.default(null),
  })
  .refine(
    (service) =>
      service.priceType !== "QUOTE" || service.startingPrice === null,
    "Quote-based services cannot specify a starting price",
  );

export const serviceUpdateSchema = z
  .strictObject({
    categoryId: serviceFields.categoryId.optional(),
    title: serviceFields.title.optional(),
    description: serviceFields.description.optional(),
    priceType: servicePriceTypeSchema.optional(),
    startingPrice: serviceFields.startingPrice.optional(),
    serviceArea: serviceAreaSchema.optional(),
  })
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one field is required",
  );

export const servicePageQuerySchema = z.strictObject(pagination);
const optionalServiceFilterIdSchema = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.uuid().optional(),
);

export const serviceListQuerySchema = servicePageQuerySchema.extend({
  categoryId: optionalServiceFilterIdSchema,
  localityId: optionalServiceFilterIdSchema,
});

const serviceCategorySchema = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  slug: z.string(),
  icon: z.string().nullable(),
});

const serviceProviderSchema = z.strictObject({
  username: z.string(),
  fullName: z.string(),
  businessName: z.string().nullable(),
  cityName: z.string(),
});

const serviceFieldsResponse = z.strictObject({
  id: z.uuid(),
  title: z.string(),
  description: z.string(),
  priceType: servicePriceTypeSchema,
  startingPrice: z.number().int().safe().min(0).nullable(),
  serviceArea: serviceAreaSchema,
  category: serviceCategorySchema,
  provider: serviceProviderSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const publicServiceResponseSchema = serviceFieldsResponse;
export const publicServiceListResponseSchema = z.strictObject({
  items: z.array(publicServiceResponseSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export const providerServiceResponseSchema = serviceFieldsResponse.extend({
  status: z.enum([
    "DRAFT",
    "PENDING_REVIEW",
    "PUBLISHED",
    "REJECTED",
    "ARCHIVED",
  ]),
  moderationReason: z.string().nullable(),
});
export const providerServiceListResponseSchema = z.strictObject({
  items: z.array(providerServiceResponseSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export const serviceSubmitResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.literal("PENDING_REVIEW"),
  updatedAt: z.iso.datetime(),
});

export const serviceCategoryListResponseSchema = z.array(serviceCategorySchema);
export const serviceCategoryAdminCreateSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  icon: z.string().trim().min(1).max(160).nullable(),
  isActive: z.boolean(),
});
export const serviceCategoryAdminPatchSchema = serviceCategoryAdminCreateSchema
  .omit({ slug: true })
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one field is required",
  );
export const serviceCategoryAdminResponseSchema = serviceCategorySchema.extend({
  isActive: z.boolean(),
});
export const serviceCategoryAdminListResponseSchema = z.strictObject({
  items: z.array(serviceCategoryAdminResponseSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export const adminServicesQuerySchema = servicePageQuerySchema;
export const adminServiceDecisionSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("PUBLISHED") }),
  z.strictObject({
    status: z.literal("REJECTED"),
    reason: z.string().trim().min(1).max(2_000),
  }),
]);
export const adminServiceResponseSchema = providerServiceResponseSchema.extend({
  providerUserId: z.uuid(),
});
export const adminServiceListResponseSchema = z.strictObject({
  items: z.array(adminServiceResponseSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});
export const adminServiceDecisionResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(["PUBLISHED", "REJECTED"]),
  updatedAt: z.iso.datetime(),
});

export type ServiceCreateInput = z.infer<typeof serviceCreateSchema>;
export type ServiceUpdateInput = z.infer<typeof serviceUpdateSchema>;
export type ServicePageQuery = z.infer<typeof servicePageQuerySchema>;
export type ServiceListQuery = z.infer<typeof serviceListQuerySchema>;
export type PublicServiceResponse = z.infer<typeof publicServiceResponseSchema>;
export type PublicServiceListResponse = z.infer<
  typeof publicServiceListResponseSchema
>;
export type ProviderServiceResponse = z.infer<
  typeof providerServiceResponseSchema
>;
export type ProviderServiceListResponse = z.infer<
  typeof providerServiceListResponseSchema
>;
export type ServiceCategoryAdminCreate = z.infer<
  typeof serviceCategoryAdminCreateSchema
>;
export type ServiceCategoryAdminPatch = z.infer<
  typeof serviceCategoryAdminPatchSchema
>;
export type ServiceCategoryAdminResponse = z.infer<
  typeof serviceCategoryAdminResponseSchema
>;
export type AdminServicesQuery = z.infer<typeof adminServicesQuerySchema>;
export type AdminServiceDecision = z.infer<typeof adminServiceDecisionSchema>;
export type AdminServiceResponse = z.infer<typeof adminServiceResponseSchema>;
export type AdminServiceDecisionResponse = z.infer<
  typeof adminServiceDecisionResponseSchema
>;
