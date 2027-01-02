"use server";

import {
  duplicateIdSchema,
  listingDuplicateReportCreateSchema,
  localityQuerySchema,
  profileUsernameSchema,
  propertyTypeQuerySchema,
  publicListingQuerySchema,
  publicListingSlugSchema,
  publicSellerListingQuerySchema,
} from "@repo/contracts";
import {
  createListingDuplicateReport,
  createListingEnquiry,
  getLocalities,
  getPropertyTypes,
  getPublicListingImages,
  getPublicSellerListings,
  searchPublicListings,
} from "@/features/listings/lib/server-listing-api";
import { runApiAction } from "@/lib/api-action-result";

export async function searchPublicListingsAction(input: unknown) {
  return runApiAction(() => searchPublicListings(publicListingQuerySchema.parse(input)));
}

export async function getPublicListingImagesAction(input: unknown) {
  return runApiAction(() => getPublicListingImages(publicListingSlugSchema.parse(input)));
}

export async function getPublicSellerListingsAction(username: unknown, input: unknown) {
  return runApiAction(() =>
    getPublicSellerListings(profileUsernameSchema.parse(username), publicSellerListingQuerySchema.parse(input)),
  );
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
      ...localityQuerySchema.omit({ page: true, pageSize: true }).parse(input),
      page: 1,
      pageSize: 50,
    });
    return getLocalities(query);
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
