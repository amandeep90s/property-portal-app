"use client";

import { useEffect, useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import {
  savedSearchCreateSchema,
  savedSearchUpdateSchema,
  type PublicListingCriteria,
  type SavedSearchCreateInput,
  type SavedSearchResponse,
  type SavedSearchUpdateInput,
} from "@repo/contracts";
import { FormCombobox } from "@/components/form/form-combobox";
import { FormInput } from "@/components/form/form-input";
import { FormSelect } from "@/components/form/form-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getLocalities, getPropertyTypes } from "../lib/listing-api";
import type { SearchFilters } from "../lib/search-state";

type SavedSearchFormValues = {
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

type SavedSearchFormProps = {
  search?: SavedSearchResponse;
  initialFilters: SearchFilters;
  isPending: boolean;
  onSave: (input: SavedSearchCreateInput | SavedSearchUpdateInput) => void;
  onCancelEdit: () => void;
};

const purposes = ["SALE", "RENT", "LEASE", "PG"] as const;
const sorts = ["newest", "price_asc", "price_desc"] as const;
const frequencies = ["OFF", "DAILY", "WEEKLY"] as const;

function formValuesFromCriteria(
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

function formValuesFromFilters(filters: SearchFilters): SavedSearchFormValues {
  return {
    purpose: filters.purpose,
    propertyTypeId: filters.propertyTypeId,
    countryCode: "IN",
    stateCode: "PB",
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

function criteriaFromForm(values: SavedSearchFormValues): Record<string, string | number> {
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

export function SavedSearchForm({ search, initialFilters, isPending, onSave, onCancelEdit }: SavedSearchFormProps) {
  const t = useTranslations("SavedSearches");
  const listingsT = useTranslations("Listings");
  const cityInputId = useId();
  const defaults = search
    ? formValuesFromCriteria(search.criteria, search.alertFrequency)
    : formValuesFromFilters(initialFilters);
  const form = useForm<SavedSearchFormValues>({ defaultValues: defaults });
  const purpose = useWatch({ control: form.control, name: "purpose" });
  const cityName = useWatch({ control: form.control, name: "cityName" }).trim();
  const [catalogCity, setCatalogCity] = useState(cityName);
  const propertyTypeId = useWatch({ control: form.control, name: "propertyTypeId" });
  const localityId = useWatch({ control: form.control, name: "localityId" });
  useEffect(() => {
    const timeout = window.setTimeout(() => setCatalogCity(cityName), 300);
    return () => window.clearTimeout(timeout);
  }, [cityName]);
  const propertyTypesQuery = useQuery({
    queryKey: ["listing-property-types", purpose || undefined],
    queryFn: () => getPropertyTypes(purpose || undefined),
    retry: false,
  });
  const localitiesQuery = useQuery({
    queryKey: ["listing-localities", catalogCity],
    queryFn: () => getLocalities(catalogCity),
    enabled: cityName.length > 0 && cityName === catalogCity,
    retry: false,
  });

  const propertyTypeOptions = (propertyTypesQuery.data ?? []).map(({ id, name }) => ({ value: id, label: name }));
  if (propertyTypeId && !propertyTypeOptions.some(({ value }) => value === propertyTypeId)) {
    propertyTypeOptions.unshift({ value: propertyTypeId, label: t("previouslySelected") });
  }
  const localityOptions = (localitiesQuery.data ?? []).map(({ id, name }) => ({ value: id, label: name }));
  if (localityId && !localityOptions.some(({ value }) => value === localityId)) {
    localityOptions.unshift({ value: localityId, label: t("previouslySelected") });
  }

  function submit(values: SavedSearchFormValues) {
    form.clearErrors();
    const candidate = savedSearchCreateSchema.safeParse({
      criteria: criteriaFromForm(values),
      alertFrequency: values.alertFrequency,
    });

    if (!candidate.success) {
      const issue = candidate.error.issues[0];
      if (issue?.path.includes("minPrice") || issue?.path.includes("maxPrice")) {
        form.setError(issue.path.includes("maxPrice") ? "maxPrice" : "minPrice", {
          type: "validate",
          message: t("invalidPriceRange"),
        });
        return;
      }
      if (issue?.path.includes("minAreaSqm") || issue?.path.includes("maxAreaSqm")) {
        form.setError(issue.path.includes("maxAreaSqm") ? "maxAreaSqm" : "minAreaSqm", {
          type: "validate",
          message: t("invalidCriteria"),
        });
        return;
      }
      if (issue?.path.includes("bedrooms")) {
        form.setError("bedrooms", { type: "validate", message: t("invalidCriteria") });
        return;
      }
      form.setError("root.criteria", { message: t("invalidCriteria") });
      return;
    }

    if (!search) {
      onSave(candidate.data);
      return;
    }

    const criteriaChanged = JSON.stringify(candidate.data.criteria) !== JSON.stringify(search.criteria);
    const frequencyChanged = candidate.data.alertFrequency !== search.alertFrequency;
    const update: SavedSearchUpdateInput = {
      ...(criteriaChanged ? { criteria: candidate.data.criteria } : {}),
      ...(frequencyChanged ? { alertFrequency: candidate.data.alertFrequency } : {}),
    };
    const parsedUpdate = savedSearchUpdateSchema.safeParse(update);
    if (!parsedUpdate.success) {
      form.setError("root.criteria", { message: t("noChanges") });
      return;
    }
    onSave(parsedUpdate.data);
  }

  const propertyTypesUnavailable = propertyTypesQuery.isError;
  const localitiesUnavailable = cityName === catalogCity && localitiesQuery.isError;

  return (
    <Card className="gap-0 rounded-xl py-0 shadow-none">
      <CardHeader className="border-b border-border px-5 py-4 sm:px-6">
        <CardTitle className="text-base">{t(search ? "editTitle" : "newTitle")}</CardTitle>
      </CardHeader>
      <CardContent className="px-5 py-5 sm:px-6">
        <form onSubmit={form.handleSubmit(submit)} className="space-y-5">
          <p className="text-sm leading-6 text-muted-foreground">{t("filterRequired")}</p>
          <FieldGroup className="grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <FormSelect
              control={form.control}
              name="purpose"
              label={t("purposeLabel")}
              placeholder={t("anyPurpose")}
              options={[
                { value: "", label: t("anyPurpose") },
                ...purposes.map((value) => ({ value, label: t(`purposes.${value}`) })),
              ]}
              onValueChange={() => form.setValue("propertyTypeId", "")}
            />
            <FormCombobox
              control={form.control}
              name="propertyTypeId"
              label={listingsT("propertyTypeLabel")}
              placeholder={propertyTypesQuery.isPending ? listingsT("loading") : listingsT("anyPropertyType")}
              emptyMessage={listingsT("noFilterOptions")}
              options={[{ value: "", label: listingsT("anyPropertyType") }, ...propertyTypeOptions]}
              disabled={propertyTypesQuery.isPending}
            />
            <div className="grid gap-2">
              <label htmlFor={cityInputId} className="text-sm font-medium">
                {t("cityLabel")}
              </label>
              <Input
                id={cityInputId}
                maxLength={120}
                autoComplete="address-level2"
                {...form.register("cityName", {
                  onChange: () => {
                    form.setValue("localityId", "");
                    form.setValue("countryCode", "IN");
                    form.setValue("stateCode", "PB");
                  },
                })}
              />
            </div>
            <FormCombobox
              control={form.control}
              name="localityId"
              label={listingsT("localityLabel")}
              placeholder={
                !cityName
                  ? listingsT("anyLocality")
                  : localitiesQuery.isPending
                    ? listingsT("loading")
                    : listingsT("anyLocality")
              }
              emptyMessage={listingsT("noFilterOptions")}
              options={[{ value: "", label: listingsT("anyLocality") }, ...localityOptions]}
              disabled={!cityName || cityName !== catalogCity || localitiesQuery.isPending}
            />
            <FormInput
              control={form.control}
              name="minPrice"
              label={t("minPriceLabel")}
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
            />
            <FormInput
              control={form.control}
              name="maxPrice"
              label={t("maxPriceLabel")}
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
            />
            <FormInput
              control={form.control}
              name="minAreaSqm"
              label={listingsT("minAreaLabel")}
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
            />
            <FormInput
              control={form.control}
              name="maxAreaSqm"
              label={listingsT("maxAreaLabel")}
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
            />
            <FormInput
              control={form.control}
              name="bedrooms"
              label={t("bedroomsLabel")}
              type="number"
              min="0"
              max="50"
              step="1"
              inputMode="numeric"
            />
            <FormSelect
              control={form.control}
              name="sort"
              label={t("sortLabel")}
              placeholder={t("sort.newest")}
              options={sorts.map((value) => ({ value, label: t(`sort.${value}`) }))}
            />
            <FormSelect
              control={form.control}
              name="alertFrequency"
              label={t("alertFrequencyLabel")}
              placeholder={t("frequency.OFF")}
              options={frequencies.map((value) => ({ value, label: t(`frequency.${value}`) }))}
            />
          </FieldGroup>

          {(propertyTypesUnavailable || localitiesUnavailable) && (
            <Alert variant="destructive">
              <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                <span>{listingsT("filterOptionsFailed")}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (propertyTypesUnavailable) void propertyTypesQuery.refetch();
                    if (localitiesUnavailable && cityName === catalogCity) void localitiesQuery.refetch();
                  }}
                >
                  {listingsT("retry")}
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {form.formState.errors.root?.criteria && (
            <Alert variant="destructive">
              <AlertDescription>{form.formState.errors.root.criteria.message}</AlertDescription>
            </Alert>
          )}
          <p className="text-sm leading-6 text-muted-foreground">{t("alertDescription")}</p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {search && (
              <Button type="button" variant="outline" onClick={onCancelEdit}>
                {t("cancelEdit")}
              </Button>
            )}
            <Button type="submit" disabled={isPending}>
              {isPending ? t("saving") : t(search ? "saveChanges" : "create")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
