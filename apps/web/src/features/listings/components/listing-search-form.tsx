"use client";

import { City, State } from "country-state-city";
import { Search, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { type FormEvent, useId, useMemo } from "react";

import type { LocalityListResponse, PropertyTypeListResponse } from "@repo/contracts";
import { FilterDrawer } from "@/components/marketplace/filter-drawer";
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
import { useIsCompactViewport } from "@/hooks/use-mobile";

import { matchesLocality, withCurrentOption } from "../lib/discovery-search";
import {
  defaultFilters,
  purposes,
  type SearchFilterErrors,
  type SearchFilters,
  sortOptions,
} from "../lib/search-state";
import { LocalityAvailabilityInfo } from "./locality-availability-info";

type FilterOption = {
  value: string;
  label: string;
  aliases?: string[];
};

type FilterComboboxProps = {
  label: string;
  description?: string;
  options: FilterOption[];
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  filter?: (option: FilterOption, query: string) => boolean;
};

function FilterCombobox({
  label,
  description,
  options,
  value,
  onValueChange,
  disabled = false,
  filter,
}: FilterComboboxProps) {
  const id = useId();
  const t = useTranslations("Listings");
  const normalizedLabel = (label: string) => label.normalize("NFC").toLocaleLowerCase();
  const exactLabels = useMemo(() => new Set(options.map((option) => normalizedLabel(option.label))), [options]);
  const activeFilter = useMemo(() => {
    if (filter) return filter;

    return (option: FilterOption, query: string) => {
      const normalizedQuery = normalizedLabel(query);
      return exactLabels.has(normalizedQuery)
        ? normalizedLabel(option.label) === normalizedQuery
        : normalizedLabel(option.label).includes(normalizedQuery);
    };
  }, [exactLabels, filter]);

  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-1.5">
        <Label htmlFor={id}>{label}</Label>
        {description && <LocalityAvailabilityInfo label={label} description={description} />}
      </div>
      <Combobox<FilterOption>
        items={options}
        value={value ? (options.find((option) => option.value === value) ?? null) : null}
        onValueChange={(option) => onValueChange(option?.value ?? "")}
        autoHighlight
        itemToStringLabel={(option) => option.label}
        isItemEqualToValue={(left, right) => left.value === right.value}
        filter={activeFilter}
        disabled={disabled}
      >
        <ComboboxInput id={id} placeholder={options[0]?.label} className="w-full" disabled={disabled} showClear />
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

type NumericFilterInputProps = {
  label: string;
  value: string;
  min: string;
  step: string;
  inputMode: "numeric" | "decimal";
  error?: string;
  max?: string;
  onChange: (value: string) => void;
};

function NumericFilterInput({ label, value, min, step, inputMode, error, max, onChange }: NumericFilterInputProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        inputMode={inputMode}
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

type ListingSearchFormProps = {
  filters: SearchFilters;
  appliedFilters: SearchFilters;
  filterErrors: SearchFilterErrors;
  onChange: (key: keyof SearchFilters, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => boolean;
  onClear: () => void;
  onRetryFilterOptions: () => void;
  propertyTypes: PropertyTypeListResponse["items"] | undefined;
  localities: LocalityListResponse["items"] | undefined;
  propertyTypesLoading: boolean;
  localitiesLoading: boolean;
  isRetryingFilterOptions: boolean;
  hasNoLocalities: boolean;
  filterOptionsError: boolean;
  validationError: boolean;
  isSearching: boolean;
};

export function ListingSearchForm(props: ListingSearchFormProps) {
  const t = useTranslations("Listings");
  const isCompact = useIsCompactViewport();
  const activeFilterCount = countActiveListingFilters(props.appliedFilters);

  if (isCompact) {
    return (
      <div className="lg:hidden">
        <FilterDrawer
          title={t("filtersTitle")}
          description={t("filtersDescription")}
          triggerLabel={t("filtersTrigger")}
          closeLabel={t("closeFilters")}
          activeCount={activeFilterCount}
          activeCountLabel={t("activeFiltersCount", { count: activeFilterCount })}
        >
          {(close) => <ListingSearchFields {...props} onAfterSubmit={close} onAfterClear={close} />}
        </FilterDrawer>
      </div>
    );
  }

  return (
    <div className="hidden lg:block">
      <Card className="gap-0 overflow-hidden rounded-2xl border border-border/70 bg-card py-0 shadow-none ring-0">
        <CardHeader className="border-b border-border/70 bg-muted/20 px-5 py-5 sm:px-7">
          <CardTitle className="flex items-center gap-2.5 text-base">
            <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-background text-primary">
              <Search className="size-4" aria-hidden="true" />
            </span>
            {t("filtersTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5 py-5 sm:px-7 sm:py-6">
          <ListingSearchFields {...props} />
        </CardContent>
      </Card>
    </div>
  );
}

function countActiveListingFilters(filters: SearchFilters) {
  const nonSortFilters: Array<keyof SearchFilters> = [
    "purpose",
    "propertyTypeId",
    "localityId",
    "minPrice",
    "maxPrice",
    "minAreaSqm",
    "maxAreaSqm",
    "bedrooms",
  ];
  const changedFields = nonSortFilters.filter((key) => filters[key] !== defaultFilters[key]).length;
  const locationChanged =
    filters.stateCode !== defaultFilters.stateCode || filters.cityName !== defaultFilters.cityName;

  return changedFields + (locationChanged ? 1 : 0);
}

type ListingSearchFieldsProps = ListingSearchFormProps & {
  onAfterSubmit?: () => void;
  onAfterClear?: () => void;
};

function ListingSearchFields({
  filters,
  filterErrors,
  onChange,
  onSubmit,
  onClear,
  onRetryFilterOptions,
  propertyTypes,
  localities,
  propertyTypesLoading,
  localitiesLoading,
  isRetryingFilterOptions,
  hasNoLocalities,
  filterOptionsError,
  validationError,
  isSearching,
  onAfterSubmit,
  onAfterClear,
}: ListingSearchFieldsProps) {
  const t = useTranslations("Listings");
  const hasCity = filters.cityName.trim().length > 0;
  const states = useMemo(() => State.getStatesOfCountry("IN"), []);
  const cities = useMemo(() => City.getCitiesOfState("IN", filters.stateCode), [filters.stateCode]);
  const stateOptions = withCurrentOption(
    states.map((state) => ({ value: state.isoCode, label: state.name })),
    filters.stateCode,
  );
  const cityOptions = withCurrentOption(
    [...new Set(cities.map((city) => city.name))].map((city) => ({ value: city, label: city })),
    filters.cityName,
  );

  return (
    <form
      method="post"
      noValidate
      onSubmit={(event) => {
        if (onSubmit(event)) onAfterSubmit?.();
      }}
      aria-busy={isSearching}
      className="space-y-6"
    >
      <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        <FilterCombobox
          label={t("stateLabel")}
          value={filters.stateCode}
          onValueChange={(value) => onChange("stateCode", value)}
          options={[{ value: "", label: t("allStates") }, ...stateOptions]}
        />

        <FilterCombobox
          label={t("cityLabel")}
          value={filters.cityName}
          onValueChange={(value) => onChange("cityName", value)}
          disabled={!filters.stateCode}
          options={[{ value: "", label: t("allCities") }, ...cityOptions]}
        />

        <FilterCombobox
          label={t("localityLabel")}
          description={hasNoLocalities ? t("noLocalitiesAvailable") : undefined}
          value={filters.localityId}
          onValueChange={(value) => onChange("localityId", value)}
          filter={matchesLocality}
          disabled={!hasCity || localitiesLoading || (localities?.length ?? 0) === 0}
          options={[
            { value: "", label: t("anyLocality") },
            ...(localities?.map((locality) => ({
              value: locality.id,
              label: locality.name,
              aliases: locality.aliases,
            })) ?? []),
          ]}
        />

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
            ...(propertyTypes?.map((propertyType) => ({
              value: propertyType.id,
              label: propertyType.name,
            })) ?? []),
          ]}
        />

        <NumericFilterInput
          label={t("minPriceLabel")}
          value={filters.minPrice}
          min="0"
          step="1"
          inputMode="numeric"
          error={filterErrors.minPrice ? t(filterErrors.minPrice) : undefined}
          onChange={(value) => onChange("minPrice", value)}
        />

        <NumericFilterInput
          label={t("maxPriceLabel")}
          value={filters.maxPrice}
          min="0"
          step="1"
          inputMode="numeric"
          error={filterErrors.maxPrice ? t(filterErrors.maxPrice) : undefined}
          onChange={(value) => onChange("maxPrice", value)}
        />

        <NumericFilterInput
          label={t("minAreaLabel")}
          value={filters.minAreaSqm}
          min="0.01"
          step="0.01"
          inputMode="decimal"
          error={filterErrors.minAreaSqm ? t(filterErrors.minAreaSqm) : undefined}
          onChange={(value) => onChange("minAreaSqm", value)}
        />

        <NumericFilterInput
          label={t("maxAreaLabel")}
          value={filters.maxAreaSqm}
          min="0.01"
          step="0.01"
          inputMode="decimal"
          error={filterErrors.maxAreaSqm ? t(filterErrors.maxAreaSqm) : undefined}
          onChange={(value) => onChange("maxAreaSqm", value)}
        />

        <NumericFilterInput
          label={t("bedroomsLabel")}
          value={filters.bedrooms}
          min="0"
          max="50"
          step="1"
          inputMode="numeric"
          error={filterErrors.bedrooms ? t(filterErrors.bedrooms) : undefined}
          onChange={(value) => onChange("bedrooms", value)}
        />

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
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isRetryingFilterOptions}
              onClick={onRetryFilterOptions}
            >
              {isRetryingFilterOptions ? t("loading") : t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            onClear();
            onAfterClear?.();
          }}
        >
          {t("clear")}
        </Button>
        <Button type="submit" disabled={isSearching}>
          <Search aria-hidden="true" />
          {isSearching ? t("loading") : t("search")}
        </Button>
      </div>
    </form>
  );
}
