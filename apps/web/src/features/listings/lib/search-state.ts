import { parseAsString } from "nuqs";
export { defaultFilters, isPurpose, purposes, sortOptions, validSort } from "./search-defaults";
export type { SearchFilterErrorKey, SearchFilterErrors, SearchFilters } from "./search-defaults";

export const searchParsers = {
  purpose: parseAsString.withDefault(""),
  propertyTypeId: parseAsString.withDefault(""),
  stateCode: parseAsString.withDefault("PB"),
  cityName: parseAsString.withDefault("Pathankot"),
  localityId: parseAsString.withDefault(""),
  minPrice: parseAsString.withDefault(""),
  maxPrice: parseAsString.withDefault(""),
  minAreaSqm: parseAsString.withDefault(""),
  maxAreaSqm: parseAsString.withDefault(""),
  bedrooms: parseAsString.withDefault(""),
  sort: parseAsString.withDefault("newest"),
};
