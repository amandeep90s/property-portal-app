import type { PublicListingCriteria } from "@repo/contracts";

import type { SearchFilters } from "./search-state";

export type SavedSearchFormValues = {
  purpose: string;
  propertyTypeId: string;
  countryCode: string;
  stateCode: string;
  cityName: string;
  localityId: string;
  minPrice: string;
  maxPrice: string;
  minAreaSqm: string;
  maxAreaSqm: string;
  bedrooms: string;
  sort: string;
  alertFrequency: "OFF" | "DAILY" | "WEEKLY";
};

export function formValuesFromCriteria(
  criteria: PublicListingCriteria,
  alertFrequency: SavedSearchFormValues["alertFrequency"],
): SavedSearchFormValues {
  return {
    purpose: criteria.purpose ?? "",
    propertyTypeId: criteria.propertyTypeId ?? "",
    countryCode: criteria.countryCode ?? "",
    stateCode: criteria.stateCode ?? "",
    cityName: criteria.cityName ?? "",
    localityId: criteria.localityId ?? "",
    minPrice: criteria.minPrice ?? "",
    maxPrice: criteria.maxPrice ?? "",
    minAreaSqm: criteria.minAreaSqm ?? "",
    maxAreaSqm: criteria.maxAreaSqm ?? "",
    bedrooms: criteria.bedrooms === undefined ? "" : String(criteria.bedrooms),
    sort: criteria.sort,
    alertFrequency,
  };
}

export function formValuesFromFilters(filters: SearchFilters): SavedSearchFormValues {
  return {
    purpose: filters.purpose,
    propertyTypeId: filters.propertyTypeId,
    countryCode: "IN",
    stateCode: filters.stateCode,
    cityName: filters.cityName,
    localityId: filters.localityId,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    minAreaSqm: filters.minAreaSqm,
    maxAreaSqm: filters.maxAreaSqm,
    bedrooms: filters.bedrooms,
    sort: filters.sort,
    alertFrequency: "OFF",
  };
}

export function criteriaFromForm(values: SavedSearchFormValues): Record<string, string | number> {
  return {
    sort: values.sort || "newest",
    ...(values.purpose ? { purpose: values.purpose } : {}),
    ...(values.propertyTypeId ? { propertyTypeId: values.propertyTypeId } : {}),
    ...(values.countryCode ? { countryCode: values.countryCode } : {}),
    ...(values.stateCode ? { stateCode: values.stateCode } : {}),
    ...(values.cityName.trim() ? { cityName: values.cityName.trim() } : {}),
    ...(values.localityId ? { localityId: values.localityId } : {}),
    ...(values.minPrice ? { minPrice: values.minPrice } : {}),
    ...(values.maxPrice ? { maxPrice: values.maxPrice } : {}),
    ...(values.minAreaSqm ? { minAreaSqm: values.minAreaSqm } : {}),
    ...(values.maxAreaSqm ? { maxAreaSqm: values.maxAreaSqm } : {}),
    ...(values.bedrooms !== "" ? { bedrooms: Number(values.bedrooms) } : {}),
  };
}
