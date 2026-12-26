"use client";

import { useQuery } from "@tanstack/react-query";
import { City, State } from "country-state-city";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";

import {
  type SavedSearchCreateInput,
  savedSearchCreateSchema,
  type SavedSearchResponse,
  type SavedSearchUpdateInput,
  savedSearchUpdateSchema,
} from "@repo/contracts";
import { FormCombobox } from "@/components/form/form-combobox";
import { FormInput } from "@/components/form/form-input";
import { FormSelect } from "@/components/form/form-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";

import { withCurrentOption } from "../lib/discovery-search";
import { getLocalities, getPropertyTypes } from "../lib/listing-api";
import {
  criteriaFromForm,
  formValuesFromCriteria,
  formValuesFromFilters,
  type SavedSearchFormValues,
} from "../lib/saved-search-criteria";
import type { SearchFilters } from "../lib/search-state";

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

export function SavedSearchForm({ search, initialFilters, isPending, onSave, onCancelEdit }: SavedSearchFormProps) {
  const t = useTranslations("SavedSearches");
  const listingsT = useTranslations("Listings");
  const defaults = search
    ? formValuesFromCriteria(search.criteria, search.alertFrequency)
    : formValuesFromFilters(initialFilters);
  const form = useForm<SavedSearchFormValues>({ defaultValues: defaults });
  const purpose = useWatch({ control: form.control, name: "purpose" });
  const countryCode = useWatch({ control: form.control, name: "countryCode" });
  const stateCode = useWatch({ control: form.control, name: "stateCode" });
  const cityName = useWatch({ control: form.control, name: "cityName" }).trim();
  const propertyTypeId = useWatch({ control: form.control, name: "propertyTypeId" });
  const localityId = useWatch({ control: form.control, name: "localityId" });
  const states = useMemo(() => State.getStatesOfCountry("IN"), []);
  const cities = useMemo(() => City.getCitiesOfState(countryCode || "IN", stateCode), [countryCode, stateCode]);
  const indianStateOptions = states.map((state) => ({ value: state.isoCode, label: state.name }));
  const stateOptions =
    countryCode && countryCode !== "IN" && stateCode
      ? [
          {
            value: stateCode,
            label: `${State.getStatesOfCountry(countryCode).find((state) => state.isoCode === stateCode)?.name ?? stateCode} (${countryCode})`,
          },
          ...indianStateOptions.filter((option) => option.value !== stateCode),
        ]
      : withCurrentOption(indianStateOptions, stateCode);
  const cityOptions = withCurrentOption(
    [...new Set(cities.map((city) => city.name))].map((city) => ({ value: city, label: city })),
    cityName,
  );
  const propertyTypesQuery = useQuery({
    queryKey: ["listing-property-types", purpose || undefined],
    queryFn: () => getPropertyTypes(purpose || undefined),
    retry: false,
  });
  const localitiesQuery = useQuery({
    queryKey: ["listing-localities", countryCode, stateCode, cityName],
    queryFn: () => getLocalities({ countryCode, stateCode, cityName }),
    enabled: Boolean(countryCode && stateCode && cityName),
    retry: false,
  });

  const propertyTypeOptions = (propertyTypesQuery.data ?? []).map(({ id, name }) => ({
    value: id,
    label: name,
  }));
  if (propertyTypeId && !propertyTypeOptions.some(({ value }) => value === propertyTypeId)) {
    propertyTypeOptions.unshift({ value: propertyTypeId, label: t("previouslySelected") });
  }
  const localityOptions = (localitiesQuery.data ?? []).map(({ id, name }) => ({
    value: id,
    label: name,
  }));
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
  const localitiesUnavailable = Boolean(countryCode && stateCode && cityName) && localitiesQuery.isError;

  return (
    <Card className="gap-0 rounded-xl py-0 shadow-none">
      <CardHeader className="border-b border-border px-5 py-4 sm:px-6">
        <CardTitle className="text-base">{t(search ? "editTitle" : "newTitle")}</CardTitle>
      </CardHeader>
      <CardContent className="px-5 py-5 sm:px-6">
        <form method="post" onSubmit={form.handleSubmit(submit)} className="space-y-5">
          <p className="text-sm leading-6 text-muted-foreground">{t("filterRequired")}</p>
          <FieldGroup className="grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <FormCombobox
              control={form.control}
              name="stateCode"
              label={listingsT("stateLabel")}
              placeholder={listingsT("allStates")}
              emptyMessage={listingsT("noFilterOptions")}
              options={[{ value: "", label: listingsT("allStates") }, ...stateOptions]}
              onValueChange={() => {
                form.setValue("countryCode", "IN", { shouldDirty: true });
                form.setValue("cityName", "", { shouldDirty: true });
                form.setValue("localityId", "", { shouldDirty: true });
              }}
            />
            <FormCombobox
              control={form.control}
              name="cityName"
              label={listingsT("cityLabel")}
              placeholder={listingsT("allCities")}
              emptyMessage={listingsT("noFilterOptions")}
              options={[{ value: "", label: listingsT("allCities") }, ...cityOptions]}
              readOnly={!stateCode}
              onValueChange={() => form.setValue("localityId", "", { shouldDirty: true })}
            />
            <FormCombobox
              control={form.control}
              name="localityId"
              label={listingsT("localityLabel")}
              placeholder={
                countryCode && stateCode && cityName && localitiesQuery.isPending
                  ? listingsT("loading")
                  : listingsT("anyLocality")
              }
              emptyMessage={listingsT("noFilterOptions")}
              options={[{ value: "", label: listingsT("anyLocality") }, ...localityOptions]}
              readOnly={!countryCode || !stateCode || !cityName || localitiesQuery.isPending}
            />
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
              readOnly={propertyTypesQuery.isPending}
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
                    if (localitiesUnavailable) void localitiesQuery.refetch();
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
