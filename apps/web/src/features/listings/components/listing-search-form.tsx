"use client";

import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Search, TriangleAlert } from "lucide-react";
import type { LocalityListResponse, PropertyTypeListResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { purposes, sortOptions, type SearchFilters } from "../lib/search-state";

type ListingSearchFormProps = {
  filters: SearchFilters;
  onChange: (key: keyof SearchFilters, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClear: () => void;
  onRetryFilterOptions: () => void;
  propertyTypes: PropertyTypeListResponse["items"] | undefined;
  localities: LocalityListResponse["items"] | undefined;
  propertyTypesLoading: boolean;
  localitiesLoading: boolean;
  filterOptionsError: boolean;
  validationError: boolean;
};

export function ListingSearchForm({
  filters,
  onChange,
  onSubmit,
  onClear,
  onRetryFilterOptions,
  propertyTypes,
  localities,
  propertyTypesLoading,
  localitiesLoading,
  filterOptionsError,
  validationError,
}: ListingSearchFormProps) {
  const t = useTranslations("Listings");
  const hasPathankotLocalities = filters.cityName.trim().toLowerCase() === "pathankot";

  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Search className="size-5 text-primary" aria-hidden="true" />
          {t("filtersTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="grid gap-2 text-sm font-medium">
              {t("purposeLabel")}
              <NativeSelect
                value={filters.purpose}
                onChange={(event) => onChange("purpose", event.currentTarget.value)}
              >
                <NativeSelectOption value="">{t("anyPurpose")}</NativeSelectOption>
                {purposes.map((purpose) => (
                  <NativeSelectOption key={purpose} value={purpose}>
                    {t(`purposes.${purpose}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>

            <label className="grid gap-2 text-sm font-medium">
              {t("propertyTypeLabel")}
              <NativeSelect
                value={filters.propertyTypeId}
                onChange={(event) => onChange("propertyTypeId", event.currentTarget.value)}
                disabled={propertyTypesLoading}
              >
                <NativeSelectOption value="">{t("anyPropertyType")}</NativeSelectOption>
                {propertyTypes?.map((propertyType) => (
                  <NativeSelectOption key={propertyType.id} value={propertyType.id}>
                    {propertyType.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>

            <label className="grid gap-2 text-sm font-medium">
              {t("cityLabel")}
              <Input
                required
                maxLength={120}
                value={filters.cityName}
                onChange={(event) => onChange("cityName", event.currentTarget.value)}
                autoComplete="address-level2"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              {t("localityLabel")}
              <NativeSelect
                value={filters.localityId}
                onChange={(event) => onChange("localityId", event.currentTarget.value)}
                disabled={!hasPathankotLocalities || localitiesLoading || (localities?.length ?? 0) === 0}
              >
                <NativeSelectOption value="">{t("anyLocality")}</NativeSelectOption>
                {localities?.map((locality) => (
                  <NativeSelectOption key={locality.id} value={locality.id}>
                    {locality.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>

            <label className="grid gap-2 text-sm font-medium">
              {t("minPriceLabel")}
              <Input
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={filters.minPrice}
                onChange={(event) => onChange("minPrice", event.currentTarget.value)}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              {t("maxPriceLabel")}
              <Input
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={filters.maxPrice}
                onChange={(event) => onChange("maxPrice", event.currentTarget.value)}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              {t("bedroomsLabel")}
              <Input
                type="number"
                min="0"
                max="50"
                step="1"
                inputMode="numeric"
                value={filters.bedrooms}
                onChange={(event) => onChange("bedrooms", event.currentTarget.value)}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              {t("sortLabel")}
              <NativeSelect value={filters.sort} onChange={(event) => onChange("sort", event.currentTarget.value)}>
                {sortOptions.map((sort) => (
                  <NativeSelectOption key={sort} value={sort}>
                    {t(`sort.${sort}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
          </div>

          {validationError && (
            <Alert variant="destructive">
              <TriangleAlert aria-hidden="true" />
              <AlertDescription>{t("invalidFilters")}</AlertDescription>
            </Alert>
          )}

          {filterOptionsError && (
            <Alert variant="destructive">
              <TriangleAlert aria-hidden="true" />
              <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                <span>{t("filterOptionsFailed")}</span>
                <Button type="button" variant="outline" size="sm" onClick={onRetryFilterOptions}>
                  {t("retry")}
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClear}>
              {t("clear")}
            </Button>
            <Button type="submit" className="h-10 px-5">
              <Search aria-hidden="true" />
              {t("search")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
