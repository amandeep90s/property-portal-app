export const purposes = ["SALE", "RENT", "LEASE", "PG"] as const;
export const sortOptions = ["newest", "price_asc", "price_desc"] as const;

export type SearchFilters = {
  purpose: string;
  propertyTypeId: string;
  stateCode: string;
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
  stateCode: "PB",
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

export function validSort(value: string): (typeof sortOptions)[number] {
  return sortOptions.find((sort) => sort === value) ?? "newest";
}
