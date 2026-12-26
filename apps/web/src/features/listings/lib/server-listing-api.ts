import "server-only";

import {
  duplicateIdSchema,
  enquiryCreateResponseSchema,
  enquiryCreateSchema,
  listingDuplicateReportCreateSchema,
  listingDuplicateReportResponseSchema,
  listingImageListResponseSchema,
  localityListResponseSchema,
  localityQuerySchema,
  profileResponseSchema,
  profileAvatarResponseSchema,
  profileUsernameSchema,
  propertyTypeListResponseSchema,
  propertyTypeQuerySchema,
  publicListingListResponseSchema,
  publicSellerListingListResponseSchema,
  publicListingQuerySchema,
  publicSellerListingQuerySchema,
  publicListingResponseSchema,
  publicListingSlugSchema,
  type LocalityListResponse,
  type LocalityQuery,
  type PropertyTypeListResponse,
  type PublicListingQuery,
  type PublicSellerListingQuery,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";
import { toQueryString } from "./to-query-string";

export async function searchPublicListings(query: PublicListingQuery) {
  const parsedQuery = publicListingQuerySchema.parse(query);
  return apiClient.request(`listings?${toQueryString(parsedQuery)}`, publicListingListResponseSchema, {
    credentials: "omit",
    cache: "no-store",
  });
}

export async function getPublicListing(slug: string) {
  const parsedSlug = publicListingSlugSchema.parse(slug);
  return apiClient.request(`listings/${encodeURIComponent(parsedSlug)}`, publicListingResponseSchema, {
    credentials: "omit",
    cache: "no-store",
  });
}

export async function getPublicListingImages(slug: string) {
  const parsedSlug = publicListingSlugSchema.parse(slug);
  return apiClient.request(`listings/${encodeURIComponent(parsedSlug)}/images`, listingImageListResponseSchema, {
    credentials: "omit",
    cache: "no-store",
  });
}

export async function getPublicSellerProfile(username: string) {
  const parsedUsername = profileUsernameSchema.parse(username);
  return apiClient.request(`profiles/${encodeURIComponent(parsedUsername)}`, profileResponseSchema, {
    credentials: "omit",
    cache: "no-store",
  });
}

export async function getPublicSellerListings(username: string, query: PublicSellerListingQuery) {
  const parsedUsername = profileUsernameSchema.parse(username);
  const parsedQuery = publicSellerListingQuerySchema.parse(query);
  return apiClient.request(
    `profiles/${encodeURIComponent(parsedUsername)}/listings?${toQueryString(parsedQuery)}`,
    publicSellerListingListResponseSchema,
    { credentials: "omit", cache: "no-store" },
  );
}

export async function createListingEnquiry(slug: string, input: unknown) {
  const parsedSlug = publicListingSlugSchema.parse(slug);
  const parsedInput = enquiryCreateSchema.parse(input);
  return apiClient.request(`listings/${encodeURIComponent(parsedSlug)}/enquiries`, enquiryCreateResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
  });
}

export async function createListingDuplicateReport(id: string, input: unknown) {
  const parsedId = duplicateIdSchema.parse({ id }).id;
  const parsedInput = listingDuplicateReportCreateSchema.parse(input);
  return apiClient.request(
    `listings/${encodeURIComponent(parsedId)}/duplicate-reports`,
    listingDuplicateReportResponseSchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsedInput),
    },
  );
}

export async function getPropertyTypes(purpose?: string) {
  const query = propertyTypeQuerySchema.parse({
    ...(purpose ? { purpose } : {}),
    page: 1,
    pageSize: 50,
  });
  const items: PropertyTypeListResponse["items"] = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await apiClient.request(
      `property-types?${toQueryString({ ...query, page })}`,
      propertyTypeListResponseSchema,
      { credentials: "omit", cache: "no-store" },
    );
    items.push(...response.items);
    hasMore = response.hasMore;
    page += 1;
  }
  return items;
}

export async function getLocalities(location: Pick<LocalityQuery, "countryCode" | "stateCode" | "cityName">) {
  const query = localityQuerySchema.parse({
    ...location,
    page: 1,
    pageSize: 50,
  });
  const items: LocalityListResponse["items"] = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await apiClient.request(
      `localities?${toQueryString({ ...query, page })}`,
      localityListResponseSchema,
      { credentials: "omit", cache: "no-store" },
    );
    items.push(...response.items);
    hasMore = response.hasMore;
    page += 1;
  }
  return items;
}

export async function getPublicSellerAvatar(username: string) {
  const parsedUsername = profileUsernameSchema.parse(username);
  return apiClient.request(`profiles/${encodeURIComponent(parsedUsername)}/avatar`, profileAvatarResponseSchema, {
    credentials: "omit",
    cache: "no-store",
  });
}
