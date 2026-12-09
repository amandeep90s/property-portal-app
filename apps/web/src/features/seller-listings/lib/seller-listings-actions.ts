"use server";

import {
  listingDraftIdSchema,
  listingDraftListQuerySchema,
  listingImageParamsSchema,
  localityQuerySchema,
  propertyTypeQuerySchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import {
  createSellerDraft,
  deleteSellerDraft,
  deleteSellerDraftImage,
  getLocalities,
  getPropertyTypes,
  getSellerDraft,
  getSellerDraftImages,
  listSellerDrafts,
  selectSellerDraftCover,
  updateSellerDraft,
  uploadSellerDraftImage,
} from "./server-seller-listings-api";

export async function listSellerDraftsAction(input: unknown) {
  return runApiAction(() => listSellerDrafts(listingDraftListQuerySchema.parse(input)));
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
    return getLocalities(query.cityName);
  });
}
