"use client";

import { useId, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Search, TriangleAlert } from "lucide-react";
import type { LocalityListResponse, PropertyTypeListResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { defaultFilters, purposes, sortOptions, type SearchFilters } from "../lib/search-state";

type FilterOption = {
  value: string;
  label: string;
};

type FilterComboboxProps = {
  label: string;
  options: FilterOption[];
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
};

function FilterCombobox({ label, options, value, onValueChange, disabled = false }: FilterComboboxProps) {
  const id = useId();
  const t = useTranslations("Listings");

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Combobox<FilterOption>
        items={options}
        value={options.find((option) => option.value === value) ?? null}
        onValueChange={(option) => onValueChange(option?.value ?? "")}
        itemToStringLabel={(option) => option.label}
        isItemEqualToValue={(left, right) => left.value === right.value}
        disabled={disabled}
      >
        <ComboboxInput id={id} className="w-full" disabled={disabled} />
        <ComboboxContent>
          <ComboboxEmpty>{t("noFilterOptions")}</ComboboxEmpty>
          <ComboboxList>
            {(option: FilterOption) => (
              <ComboboxItem key={option.value} value={option}>
                {option.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}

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
    <Card className="mb-10 gap-0 overflow-hidden rounded-2xl border-border/70 bg-card shadow-sm py-0">
      <CardHeader className="border-b border-border/70 bg-muted/25 px-5 py-4 sm:px-7">
        <CardTitle className="flex items-center gap-2.5 text-base">
          <span className="flex size-8 items-center justify-center rounded-lg border border-border bg-background text-foreground">
            <Search className="size-4" aria-hidden="true" />
          </span>
          {t("filtersTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-5 py-6 sm:px-7 sm:py-7">
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
            <FilterCombobox
              label={t("purposeLabel")}
              value={filters.purpose}
              onValueChange={(value) => onChange("purpose", value)}
              options={[
                { value: "", label: t("anyPurpose") },
                ...purposes.map((purpose) => ({ value: purpose, label: t(`purposes.${purpose}`) })),
              ]}
            />

            <FilterCombobox
              label={t("propertyTypeLabel")}
              value={filters.propertyTypeId}
              onValueChange={(value) => onChange("propertyTypeId", value)}
              disabled={propertyTypesLoading}
              options={[
                { value: "", label: t("anyPropertyType") },
                ...(propertyTypes?.map((propertyType) => ({ value: propertyType.id, label: propertyType.name })) ?? []),
              ]}
            />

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

            <FilterCombobox
              label={t("localityLabel")}
              value={filters.localityId}
              onValueChange={(value) => onChange("localityId", value)}
              disabled={!hasPathankotLocalities || localitiesLoading || (localities?.length ?? 0) === 0}
              options={[
                { value: "", label: t("anyLocality") },
                ...(localities?.map((locality) => ({ value: locality.id, label: locality.name })) ?? []),
              ]}
            />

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
              {t("minAreaLabel")}
              <Input
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                value={filters.minAreaSqm}
                onChange={(event) => onChange("minAreaSqm", event.currentTarget.value)}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium">
              {t("maxAreaLabel")}
              <Input
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                value={filters.maxAreaSqm}
                onChange={(event) => onChange("maxAreaSqm", event.currentTarget.value)}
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

            <FilterCombobox
              label={t("sortLabel")}
              value={filters.sort}
              onValueChange={(value) => onChange("sort", value || defaultFilters.sort)}
              options={sortOptions.map((sort) => ({ value: sort, label: t(`sort.${sort}`) }))}
            />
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
            <Button type="submit">
              <Search aria-hidden="true" />
              {t("search")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
