import { parseAsString } from "nuqs";

export const purposes = ["SALE", "RENT", "LEASE", "PG"] as const;
export const sortOptions = ["newest", "price_asc", "price_desc"] as const;

export const searchParsers = {
  purpose: parseAsString.withDefault(""),
  propertyTypeId: parseAsString.withDefault(""),
  cityName: parseAsString.withDefault("Pathankot"),
  localityId: parseAsString.withDefault(""),
  minPrice: parseAsString.withDefault(""),
  maxPrice: parseAsString.withDefault(""),
  minAreaSqm: parseAsString.withDefault(""),
  maxAreaSqm: parseAsString.withDefault(""),
  bedrooms: parseAsString.withDefault(""),
  sort: parseAsString.withDefault("newest"),
};

export type SearchFilters = {
  purpose: string;
  propertyTypeId: string;
  cityName: string;
  localityId: string;
  minPrice: string;
  maxPrice: string;
  minAreaSqm: string;
  maxAreaSqm: string;
  bedrooms: string;
  sort: string;
};

export type SearchFilterErrorKey = "invalidPrice" | "invalidArea" | "invalidBedrooms";
export type SearchFilterErrors = Partial<Record<keyof SearchFilters, SearchFilterErrorKey>>;

export const defaultFilters: SearchFilters = {
  purpose: "",
  propertyTypeId: "",
  cityName: "Pathankot",
  localityId: "",
  minPrice: "",
  maxPrice: "",
  minAreaSqm: "",
  maxAreaSqm: "",
  bedrooms: "",
  sort: "newest",
};

export function isPurpose(value: string): value is (typeof purposes)[number] {
  return purposes.some((purpose) => purpose === value);
}

export function toListingQueryInput(filters: SearchFilters, page: number): Record<string, string | number | undefined> {
  return {
    page,
    pageSize: 12,
    countryCode: "IN",
    stateCode: "PB",
    ...(filters.purpose ? { purpose: filters.purpose } : {}),
    ...(filters.propertyTypeId ? { propertyTypeId: filters.propertyTypeId } : {}),
    ...(filters.cityName.trim() ? { cityName: filters.cityName.trim() } : {}),
    ...(filters.localityId ? { localityId: filters.localityId } : {}),
    ...(filters.minPrice ? { minPrice: filters.minPrice } : {}),
    ...(filters.maxPrice ? { maxPrice: filters.maxPrice } : {}),
    ...(filters.minAreaSqm ? { minAreaSqm: filters.minAreaSqm } : {}),
    ...(filters.maxAreaSqm ? { maxAreaSqm: filters.maxAreaSqm } : {}),
    ...(filters.bedrooms ? { bedrooms: Number(filters.bedrooms) } : {}),
    sort: filters.sort,
  };
}

export function validSort(value: string): (typeof sortOptions)[number] {
  return sortOptions.find((sort) => sort === value) ?? "newest";
}
