"use client";

import { useQuery } from "@tanstack/react-query";

import type { ListingImageListResponse } from "@repo/contracts";

import { getPublicListingImages } from "./listing-api";

export function useListingImages(slug: string, enabled = true) {
  return useQuery({
    queryKey: ["public-listing-images", slug],
    queryFn: () => getPublicListingImages(slug),
    enabled,
    staleTime: 0,
    gcTime: 0,
    refetchInterval: 40_000,
    refetchOnWindowFocus: "always",
    retry: false,
  });
}

export function orderedListingImages(items: ListingImageListResponse["items"]) {
  return [...items].sort(
    (left, right) => Number(right.isCover) - Number(left.isCover) || left.sortOrder - right.sortOrder,
  );
}
