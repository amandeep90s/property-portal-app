"use server";

import {
  duplicateIdSchema,
  listingDuplicateReportCreateSchema,
  localityQuerySchema,
  propertyTypeQuerySchema,
  publicListingQuerySchema,
  publicListingSlugSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import {
  createListingDuplicateReport,
  createListingEnquiry,
  getLocalities,
  getPropertyTypes,
  getPublicListingImages,
  searchPublicListings,
} from "@/features/listings/lib/server-listing-api";

export async function searchPublicListingsAction(input: unknown) {
  return runApiAction(() => searchPublicListings(publicListingQuerySchema.parse(input)));
}

export async function getPublicListingImagesAction(input: unknown) {
  return runApiAction(() => getPublicListingImages(publicListingSlugSchema.parse(input)));
}

export async function getPropertyTypesAction(input?: unknown) {
  return runApiAction(() => {
    const query = propertyTypeQuerySchema.parse({
      ...(input === undefined ? {} : { purpose: input }),
      page: 1,
      pageSize: 50,
    });
    return getPropertyTypes(query.purpose);
  });
}

export async function getLocalitiesAction(input: unknown) {
  return runApiAction(() => {
    const query = localityQuerySchema.parse({
      countryCode: "IN",
      stateCode: "PB",
      cityName: input,
      page: 1,
      pageSize: 50,
    });
    return getLocalities(query.cityName);
  });
}

export async function createListingEnquiryAction(slug: unknown, input: unknown) {
  return runApiAction(() => createListingEnquiry(publicListingSlugSchema.parse(slug), input));
}

export async function createListingDuplicateReportAction(id: unknown, input: unknown) {
  return runApiAction(() =>
    createListingDuplicateReport(duplicateIdSchema.parse({ id }).id, listingDuplicateReportCreateSchema.parse(input)),
  );
}
