"use server";

import {
  duplicateAppealCreateSchema,
  listingAuthorityAttestationSchema,
  listingDraftIdSchema,
  listingImageParamsSchema,
  localityQuerySchema,
  propertyTypeQuerySchema,
  sellerListingLifecycleActionSchema,
  sellerListingListQuerySchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import {
  createSellerDraft,
  createSellerListingDuplicateAppeal,
  deleteSellerDraft,
  deleteSellerDraftImage,
  getLocalities,
  getPropertyTypes,
  getSellerDraft,
  getSellerDraftImages,
  listSellerListings,
  selectSellerDraftCover,
  submitSellerListing,
  updateSellerDraft,
  updateSellerListingLifecycle,
  uploadSellerDraftImage,
} from "./server-seller-listings-api";

export async function listSellerListingsAction(input: unknown) {
  return runApiAction(() => listSellerListings(sellerListingListQuerySchema.parse(input)));
}

export async function submitSellerListingAction(id: unknown, input: unknown) {
  return runApiAction(() =>
    submitSellerListing(listingDraftIdSchema.parse({ id }).id, listingAuthorityAttestationSchema.parse(input)),
  );
}

export async function updateSellerListingLifecycleAction(id: unknown, action: unknown) {
  return runApiAction(() => {
    const parsedId = listingDraftIdSchema.parse({ id }).id;
    const parsedAction = sellerListingLifecycleActionSchema.parse(action);
    return updateSellerListingLifecycle(parsedId, parsedAction);
  });
}

export async function createSellerListingDuplicateAppealAction(id: unknown, input: unknown) {
  return runApiAction(() => {
    const parsedId = listingDraftIdSchema.parse({ id }).id;
    const parsedInput = duplicateAppealCreateSchema.parse(input);
    return createSellerListingDuplicateAppeal(parsedId, parsedInput);
  });
}

export async function getSellerDraftAction(input: unknown) {
  return runApiAction(() => getSellerDraft(listingDraftIdSchema.parse({ id: input }).id));
}

export async function createSellerDraftAction(input: unknown) {
  return runApiAction(() => createSellerDraft(input));
}

export async function updateSellerDraftAction(id: unknown, input: unknown) {
  return runApiAction(() => updateSellerDraft(id, input));
}

export async function deleteSellerDraftAction(input: unknown) {
  return runApiAction(() => deleteSellerDraft(listingDraftIdSchema.parse({ id: input }).id));
}

export async function getSellerDraftImagesAction(input: unknown) {
  return runApiAction(() => getSellerDraftImages(listingDraftIdSchema.parse({ id: input }).id));
}

export async function uploadSellerDraftImageAction(id: unknown, formData: FormData) {
  return runApiAction(() => uploadSellerDraftImage(id, formData));
}

export async function deleteSellerDraftImageAction(id: unknown, imageId: unknown) {
  return runApiAction(() => {
    const parsed = listingImageParamsSchema.parse({ id, imageId });
    return deleteSellerDraftImage(parsed.id, parsed.imageId);
  });
}

export async function selectSellerDraftCoverAction(id: unknown, imageId: unknown) {
  return runApiAction(() => {
    const parsed = listingImageParamsSchema.parse({ id, imageId });
    return selectSellerDraftCover(parsed.id, parsed.imageId);
  });
}

export async function getSellerPropertyTypesAction(purpose: unknown) {
  return runApiAction(() => {
    const query = propertyTypeQuerySchema.parse({
      ...(purpose === undefined || purpose === "" ? {} : { purpose }),
      page: 1,
      pageSize: 50,
    });
    return getPropertyTypes(query.purpose);
  });
}

export async function getSellerLocalitiesAction(cityName: unknown) {
  return runApiAction(() => {
    const query = localityQuerySchema.parse({
      countryCode: "IN",
      stateCode: "PB",
      cityName,
      page: 1,
      pageSize: 50,
    });
    return getLocalities({
      countryCode: query.countryCode,
      stateCode: query.stateCode,
      cityName: query.cityName,
    });
  });
}
