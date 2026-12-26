import "server-only";

import {
  duplicateAppealCreateSchema,
  duplicateAppealResponseSchema,
  listingAuthorityAttestationSchema,
  listingDraftIdSchema,
  listingDraftInputSchema,
  listingDraftPatchSchema,
  listingDraftResponseSchema,
  listingImageListResponseSchema,
  listingImageParamsSchema,
  listingImageUploadResponseSchema,
  listingLifecycleResponseSchema,
  sellerListingLifecycleActionSchema,
  sellerListingListQuerySchema,
  sellerListingListResponseSchema,
  submitListingResponseSchema,
} from "@repo/contracts";
import { getLocalities, getPropertyTypes } from "@/features/listings/lib/server-listing-api";
import { toQueryString } from "@/features/listings/lib/to-query-string";
import { apiClient } from "@/lib/server-api-client";

export async function listSellerListings(query: unknown) {
  const parsedQuery = sellerListingListQuerySchema.parse(query);
  return apiClient.request(`listings/seller/mine?${toQueryString(parsedQuery)}`, sellerListingListResponseSchema, {
    cache: "no-store",
  });
}

export async function submitSellerListing(id: unknown, input: unknown) {
  const { id: parsedId } = listingDraftIdSchema.parse({ id });
  const attestation = listingAuthorityAttestationSchema.parse(input);
  return apiClient.request(`listings/drafts/${encodeURIComponent(parsedId)}/submit`, submitListingResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(attestation),
  });
}

export async function updateSellerListingLifecycle(id: unknown, action: unknown) {
  const { id: parsedId } = listingDraftIdSchema.parse({ id });
  const parsedAction = sellerListingLifecycleActionSchema.parse(action);
  const paths = {
    pause: "pause",
    "confirm-availability": "confirm-availability",
    "mark-sold": "mark-sold",
    "mark-rented": "mark-rented",
    "mark-leased": "mark-leased",
    renew: "renew",
  } satisfies Record<typeof parsedAction, string>;
  return apiClient.request(
    `listings/${encodeURIComponent(parsedId)}/${paths[parsedAction]}`,
    listingLifecycleResponseSchema,
    { method: "POST" },
  );
}

export async function createSellerListingDuplicateAppeal(id: unknown, input: unknown) {
  const { id: parsedId } = listingDraftIdSchema.parse({ id });
  const parsedInput = duplicateAppealCreateSchema.parse(input);
  return apiClient.request(
    `listings/${encodeURIComponent(parsedId)}/duplicate-appeals`,
    duplicateAppealResponseSchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsedInput),
    },
  );
}

export async function getSellerDraft(id: unknown) {
  const { id: parsedId } = listingDraftIdSchema.parse({ id });
  return apiClient.request(`listings/drafts/${encodeURIComponent(parsedId)}`, listingDraftResponseSchema, {
    cache: "no-store",
  });
}

export async function createSellerDraft(input: unknown) {
  const parsedInput = listingDraftInputSchema.parse(input);
  return apiClient.request("listings/drafts", listingDraftResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
  });
}

export async function updateSellerDraft(id: unknown, input: unknown) {
  const { id: parsedId } = listingDraftIdSchema.parse({ id });
  const parsedInput = listingDraftPatchSchema.parse(input);
  return apiClient.request(`listings/drafts/${encodeURIComponent(parsedId)}`, listingDraftResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
  });
}

export async function deleteSellerDraft(id: unknown) {
  const { id: parsedId } = listingDraftIdSchema.parse({ id });
  return apiClient.requestNoContent(`listings/drafts/${encodeURIComponent(parsedId)}`, {
    method: "DELETE",
  });
}

export async function getSellerDraftImages(id: unknown) {
  const { id: parsedId } = listingDraftIdSchema.parse({ id });
  return apiClient.request(`listings/drafts/${encodeURIComponent(parsedId)}/images`, listingImageListResponseSchema, {
    cache: "no-store",
  });
}

export async function uploadSellerDraftImage(id: unknown, formData: FormData) {
  const { id: parsedId } = listingDraftIdSchema.parse({ id });
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024) {
    throw new Error("Choose an image no larger than 5 MiB.");
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Only JPEG, PNG, and WebP images are supported.");
  }

  const upload = new FormData();
  upload.set("file", file);
  return apiClient.request(`listings/drafts/${encodeURIComponent(parsedId)}/images`, listingImageUploadResponseSchema, {
    method: "POST",
    body: upload,
  });
}

export async function deleteSellerDraftImage(id: unknown, imageId: unknown) {
  const { id: parsedId, imageId: parsedImageId } = listingImageParamsSchema.parse({ id, imageId });
  return apiClient.requestNoContent(
    `listings/drafts/${encodeURIComponent(parsedId)}/images/${encodeURIComponent(parsedImageId)}`,
    { method: "DELETE" },
  );
}

export async function selectSellerDraftCover(id: unknown, imageId: unknown) {
  const { id: parsedId, imageId: parsedImageId } = listingImageParamsSchema.parse({ id, imageId });
  return apiClient.requestNoContent(
    `listings/drafts/${encodeURIComponent(parsedId)}/images/${encodeURIComponent(parsedImageId)}/cover`,
    { method: "POST" },
  );
}

export { getLocalities, getPropertyTypes };
