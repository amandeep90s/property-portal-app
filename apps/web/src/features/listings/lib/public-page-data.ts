import "server-only";

import { cache } from "react";
import { notFound } from "next/navigation";
import { ApiClientError } from "@repo/api-client";
import { profileUsernameSchema, publicListingSlugSchema } from "@repo/contracts";
import { getPublicListing, getPublicSellerProfile } from "./server-listing-api";

async function requirePublicResource<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) notFound();
    throw error;
  }
}

export const loadPublicListing = cache(async (slug: string) => {
  if (!publicListingSlugSchema.safeParse(slug).success) notFound();
  return requirePublicResource(() => getPublicListing(slug));
});

export const loadPublicSellerProfile = cache(async (username: string) => {
  if (!profileUsernameSchema.safeParse(username).success) notFound();
  return requirePublicResource(() => getPublicSellerProfile(username));
});
