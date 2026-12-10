import {
  createListingDuplicateReportAction,
  createListingEnquiryAction,
  getLocalitiesAction,
  getPropertyTypesAction,
  getPublicListingImagesAction,
  searchPublicListingsAction,
} from "@/features/listings/lib/listing-actions";
import { unwrapApiAction } from "@/lib/api-action-result";
import type { ListingDuplicateReportCreate, PublicListingQuery } from "@repo/contracts";

export async function searchPublicListings(query: PublicListingQuery) {
  return unwrapApiAction(await searchPublicListingsAction(query));
}

export async function getPublicListingImages(slug: string) {
  return unwrapApiAction(await getPublicListingImagesAction(slug));
}

export async function getPropertyTypes(purpose?: string) {
  return unwrapApiAction(await getPropertyTypesAction(purpose));
}

export async function getLocalities(cityName: string) {
  return unwrapApiAction(await getLocalitiesAction(cityName));
}

export async function createListingEnquiry(slug: string, input: unknown) {
  return unwrapApiAction(await createListingEnquiryAction(slug, input));
}

export async function createListingDuplicateReport(id: string, input: ListingDuplicateReportCreate) {
  return unwrapApiAction(await createListingDuplicateReportAction(id, input));
}
