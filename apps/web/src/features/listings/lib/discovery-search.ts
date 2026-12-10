import type { SearchFilterErrors, SearchFilters } from "./search-state";

type SearchValidationIssue = {
  path: readonly unknown[];
};

export function searchFilterErrors(issues: readonly SearchValidationIssue[]): SearchFilterErrors {
  const errors: SearchFilterErrors = {};

  for (const issue of issues) {
    const field = issue.path[0];
    if (field === "minPrice" || field === "maxPrice") {
      errors[field] = "invalidPrice";
    } else if (field === "minAreaSqm" || field === "maxAreaSqm") {
      errors[field] = "invalidArea";
    } else if (field === "bedrooms") {
      errors.bedrooms = "invalidBedrooms";
    }
  }

  return errors;
}

export function savedSearchHref(filters: SearchFilters): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value || key === "cityName" || key === "stateCode") search.set(key, value);
  }
  return `/saved-searches?${search.toString()}`;
}

export function updateSearchFilter(filters: SearchFilters, key: keyof SearchFilters, value: string): SearchFilters {
  if (filters[key] === value) return filters;
  return {
    ...filters,
    [key]: value,
    ...(key === "purpose" ? { propertyTypeId: "" } : {}),
    ...(key === "stateCode" ? { cityName: "", localityId: "" } : {}),
    ...(key === "cityName" ? { localityId: "" } : {}),
  };
}

export function toListingQueryInput(filters: SearchFilters, page: number): Record<string, string | number | undefined> {
  return {
    page,
    pageSize: 12,
    countryCode: "IN",
    ...(filters.stateCode ? { stateCode: filters.stateCode } : {}),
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

export function withCurrentOption(options: { value: string; label: string }[], value: string) {
  return value && !options.some((option) => option.value === value) ? [{ value, label: value }, ...options] : options;
}

export function matchesLocality(option: { label: string; aliases?: string[] }, query: string): boolean {
  const normalizedQuery = query.normalize("NFC").toLocaleLowerCase();
  return [option.label, ...(option.aliases ?? [])].some((name) =>
    name.normalize("NFC").toLocaleLowerCase().includes(normalizedQuery),
  );
}
