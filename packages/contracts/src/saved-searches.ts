import { z } from "zod";
import { publicListingCriteriaSchema } from "./listing-publication.js";

const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
};
const alertFrequencySchema = z.enum(["OFF", "DAILY", "WEEKLY"]);

export const savedSearchCriteriaSchema = publicListingCriteriaSchema.refine(
  (criteria) =>
    [
      criteria.purpose,
      criteria.propertyTypeId,
      criteria.countryCode,
      criteria.stateCode,
      criteria.cityName,
      criteria.localityId,
      criteria.minPrice,
      criteria.maxPrice,
      criteria.minAreaSqm,
      criteria.maxAreaSqm,
      criteria.bedrooms,
    ].some((value) => value !== undefined),
  {
    message: "At least one search filter is required",
    path: [],
  },
);

export const savedSearchCreateSchema = z.strictObject({
  criteria: savedSearchCriteriaSchema,
  alertFrequency: alertFrequencySchema.optional(),
});

export const savedSearchUpdateSchema = z
  .strictObject({
    criteria: savedSearchCriteriaSchema.optional(),
    alertFrequency: alertFrequencySchema.optional(),
  })
  .refine(
    (input) =>
      input.criteria !== undefined || input.alertFrequency !== undefined,
    {
      message: "At least one saved-search field must be updated",
    },
  );

export const savedSearchIdSchema = z.strictObject({
  id: z.uuid(),
});

export const savedSearchListQuerySchema = z.strictObject(pagination);

export const savedSearchResponseSchema = z.strictObject({
  id: z.uuid(),
  criteria: savedSearchCriteriaSchema,
  alertFrequency: alertFrequencySchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const savedSearchListResponseSchema = z.strictObject({
  items: z.array(savedSearchResponseSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  hasMore: z.boolean(),
});

export type SavedSearchCreateInput = z.infer<typeof savedSearchCreateSchema>;
export type SavedSearchUpdateInput = z.infer<typeof savedSearchUpdateSchema>;
export type SavedSearchListQuery = z.infer<typeof savedSearchListQuerySchema>;
export type SavedSearchResponse = z.infer<typeof savedSearchResponseSchema>;
export type SavedSearchListResponse = z.infer<
  typeof savedSearchListResponseSchema
>;
