import type { SearchFilters } from "./search-state";

const filterKeys = [
  "purpose",
  "propertyTypeId",
  "stateCode",
  "cityName",
  "localityId",
  "minPrice",
  "maxPrice",
  "minAreaSqm",
  "maxAreaSqm",
  "bedrooms",
  "sort",
] as const satisfies readonly (keyof SearchFilters)[];

export function listingSearchHref(filters: SearchFilters): string {
  const search = new URLSearchParams();
  for (const key of filterKeys) {
    if (filters[key] || key === "cityName" || key === "stateCode") search.set(key, filters[key]);
  }
  return `/listings?${search}`;
}

export function legacyListingSearchHref(params: Record<string, string | string[] | undefined>): string | null {
  if (!filterKeys.some((key) => params[key] !== undefined)) return null;
  const search = new URLSearchParams();
  for (const key of filterKeys) {
    const value = params[key];
    if (typeof value === "string") search.set(key, value);
    else if (Array.isArray(value)) {
      for (const item of value) search.append(key, item);
    }
  }
  return `/listings?${search}`;
}
