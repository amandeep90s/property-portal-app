"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { City } from "country-state-city";
import { Building2, ListChecks, MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { ApiClientError } from "@repo/api-client";
import type { ListingDraftResponse } from "@repo/contracts";
import { listingDraftInputSchema } from "@repo/contracts";
import { FormCombobox } from "@/components/form/form-combobox";
import { FormField, type FormOption } from "@/components/form/form-field";
import { FormInput } from "@/components/form/form-input";
import { FormSelect } from "@/components/form/form-select";
import { FormTextarea } from "@/components/form/form-textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldGroup } from "@/components/ui/field";
import { isOwnFormFieldName } from "@/lib/is-own-form-field-name";

import { sellerListingsApi } from "../lib/seller-listings-api";
import { SellerDraftPhotos } from "./seller-draft-photos";

type ListingFormValues = {
  title: string;
  description: string;
  purpose: string;
  propertyTypeId: string;
  cityName: string;
  localityId: string;
  address: string;
  price: string;
  priceType: string;
  negotiable: boolean;
  areaValue: string;
  areaUnit: string;
  areaBasis: string;
  bedrooms: string;
  bathrooms: string;
  furnishing: string;
};

function toFormValues(draft: ListingDraftResponse | null): ListingFormValues {
  return {
    title: draft?.title ?? "",
    description: draft?.description ?? "",
    purpose: draft?.purpose ?? "SALE",
    propertyTypeId: draft?.propertyTypeId ?? "",
    cityName: draft?.cityName ?? "Pathankot",
    localityId: draft?.localityId ?? "",
    address: draft?.address ?? "",
    price: draft?.price ?? "",
    priceType: draft?.priceType ?? "TOTAL",
    negotiable: draft?.negotiable ?? false,
    areaValue: draft?.areaValue ?? "",
    areaUnit: draft?.areaUnit ?? "",
    areaBasis: draft?.areaBasis ?? "UNSPECIFIED",
    bedrooms: draft?.bedrooms === null || draft?.bedrooms === undefined ? "" : String(draft.bedrooms),
    bathrooms: draft?.bathrooms === null || draft?.bathrooms === undefined ? "" : String(draft.bathrooms),
    furnishing: draft?.furnishing ?? "",
  };
}

function parseFormValues(values: ListingFormValues) {
  return listingDraftInputSchema.safeParse({
    title: values.title,
    description: values.description,
    purpose: values.purpose,
    propertyTypeId: values.propertyTypeId,
    countryCode: "IN",
    stateCode: "PB",
    cityName: values.cityName,
    localityId: values.localityId || null,
    address: values.address || null,
    price: values.price || null,
    priceType: values.priceType,
    negotiable: values.negotiable,
    areaValue: values.areaValue || null,
    areaUnit: values.areaUnit || null,
    areaBasis: values.areaBasis,
    bedrooms: values.bedrooms === "" ? null : Number(values.bedrooms),
    bathrooms: values.bathrooms === "" ? null : Number(values.bathrooms),
    furnishing: values.furnishing || null,
  });
}

function getFieldErrors(error: z.ZodError) {
  return error.issues.filter((issue) => issue.path.length > 0);
}

function isListingFormField(
  field: PropertyKey | undefined,
  values: ListingFormValues,
): field is keyof ListingFormValues {
  return typeof field === "string" && Object.prototype.hasOwnProperty.call(values, field);
}

export function SellerListingForm({ draft }: { draft: ListingDraftResponse | null }) {
  const t = useTranslations("SellerListings");
  const listingsT = useTranslations("Listings");
  const validationMessages: Partial<Record<keyof ListingFormValues, string>> = {
    title: t("validation.title"),
    propertyTypeId: t("validation.propertyType"),
    cityName: t("validation.city"),
    price: t("validation.price"),
    areaValue: t("validation.area"),
    areaUnit: t("validation.area"),
    bedrooms: t("validation.wholeNumber"),
    bathrooms: t("validation.wholeNumber"),
  };
  const router = useRouter();
  const queryClient = useQueryClient();
  const locale = useLocale();
  const form = useForm<ListingFormValues>({ defaultValues: toFormValues(draft) });
  const purpose = useWatch({ control: form.control, name: "purpose" });
  const cityName = useWatch({ control: form.control, name: "cityName" });
  const selectedLocalityId = useWatch({ control: form.control, name: "localityId" });
  const areaValue = useWatch({ control: form.control, name: "areaValue" });
  const areaUnit = useWatch({ control: form.control, name: "areaUnit" });
  const furnishing = useWatch({ control: form.control, name: "furnishing" });
  const propertyTypesQuery = useQuery({
    queryKey: ["seller-property-types", purpose],
    queryFn: () => sellerListingsApi.getPropertyTypes(purpose),
    enabled: Boolean(purpose),
    retry: false,
  });
  const localitiesQuery = useQuery({
    queryKey: ["seller-localities", cityName],
    queryFn: () => sellerListingsApi.getLocalities(cityName),
    enabled: Boolean(cityName),
    retry: false,
  });
  const cityOptions = useMemo(
    () => [...new Set(City.getCitiesOfState("IN", "PB").map((city) => city.name))].sort((a, b) => a.localeCompare(b)),
    [],
  );
  const citySelectionOptions = cityOptions.includes(cityName)
    ? cityOptions.map((name) => ({ value: name, label: name }))
    : [{ value: cityName, label: cityName }, ...cityOptions.map((name) => ({ value: name, label: name }))];
  const propertyOptions: FormOption[] = (propertyTypesQuery.data ?? []).map((propertyType) => ({
    value: propertyType.id,
    label: propertyType.name,
  }));
  if (
    draft?.purpose === purpose &&
    draft.propertyTypeId &&
    !propertyOptions.some((option) => option.value === draft.propertyTypeId)
  ) {
    propertyOptions.push({
      value: draft.propertyTypeId,
      label: t("previousPropertyType"),
      disabled: true,
    });
  }
  const localityOptions: FormOption[] = (localitiesQuery.data ?? []).map((locality) => ({
    value: locality.id,
    label: locality.name,
  }));
  if (
    draft?.cityName === cityName &&
    draft.localityId &&
    !localityOptions.some((option) => option.value === draft.localityId)
  ) {
    localityOptions.push({ value: draft.localityId, label: t("previousLocality"), disabled: true });
  }
  const saveMutation = useMutation({
    mutationFn: async (input: z.infer<typeof listingDraftInputSchema>) => {
      if (draft) return sellerListingsApi.updateDraft(draft.id, input);
      return sellerListingsApi.createDraft(input);
    },
    onSuccess: async (savedDraft) => {
      await queryClient.invalidateQueries({ queryKey: ["seller-listings"] });
      await queryClient.setQueryData(["seller-listing-draft", savedDraft.id], savedDraft);
      if (!draft) router.replace(`/seller/listings/${encodeURIComponent(savedDraft.id)}`);
    },
  });
  const { clearErrors, subscribe } = form;
  const resetSaveMutation = saveMutation.reset;
  useEffect(() => {
    const unsubscribe = subscribe({
      formState: { values: true },
      callback: ({ name, values }) => {
        if (isOwnFormFieldName(name, values)) {
          clearErrors(name);
          resetSaveMutation();
        }
      },
    });
    return unsubscribe;
  }, [clearErrors, resetSaveMutation, subscribe]);

  function submit(values: ListingFormValues) {
    form.clearErrors();
    resetSaveMutation();
    const parsed = parseFormValues(values);
    if (!parsed.success) {
      for (const issue of getFieldErrors(parsed.error)) {
        const field = issue.path[0];
        if (isListingFormField(field, values)) {
          form.setError(field, { message: validationMessages[field] ?? t("invalidField") });
        }
      }
      return;
    }
    saveMutation.mutate(parsed.data);
  }

  const apiValidationError =
    saveMutation.error instanceof ApiClientError &&
    (saveMutation.error.status === 400 || saveMutation.error.status === 422);

  return (
    <div className="mx-auto grid w-full container items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(20rem,0.8fr)]">
      <Card className="overflow-hidden rounded-xl border-border/80 bg-card shadow-none">
        <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
          <h2 className="font-heading text-2xl font-medium tracking-tight">{t("propertyInformation")}</h2>
          <CardDescription>{t("privateDraftNotice")}</CardDescription>
        </CardHeader>
        <CardContent className="px-5 py-5 sm:px-7 sm:py-6">
          <form method="post" noValidate onSubmit={form.handleSubmit(submit)} className="space-y-6">
            <FieldGroup>
              <SectionHeading icon={Building2} title={t("formSections.overview")} />
              <FormInput
                control={form.control}
                name="title"
                label={t("titleLabel")}
                requiredIndicator
                required
                maxLength={240}
              />
              <FormTextarea
                control={form.control}
                name="description"
                label={t("descriptionLabel")}
                description={t("descriptionHint")}
                maxLength={20_000}
                rows={5}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <FormSelect
                  control={form.control}
                  name="purpose"
                  label={listingsT("purposeLabel")}
                  requiredIndicator
                  options={["SALE", "RENT", "LEASE", "PG"].map((value) => ({
                    value,
                    label: listingsT(`purposes.${value}`),
                  }))}
                  placeholder={listingsT("anyPurpose")}
                  onValueChange={() => {
                    form.setValue("propertyTypeId", "", { shouldDirty: true });
                    form.setValue("localityId", "", { shouldDirty: true });
                  }}
                />
                <FormCombobox
                  control={form.control}
                  name="propertyTypeId"
                  label={t("propertyType")}
                  requiredIndicator
                  options={propertyOptions}
                  placeholder={t("selectPropertyType")}
                  emptyMessage={listingsT("noFilterOptions")}
                  readOnly={propertyTypesQuery.isPending || !propertyTypesQuery.data?.length}
                  labelAction={
                    propertyTypesQuery.isError ? (
                      <Button type="button" variant="ghost" size="sm" onClick={() => void propertyTypesQuery.refetch()}>
                        {t("retry")}
                      </Button>
                    ) : undefined
                  }
                  onValueChange={() => form.clearErrors("propertyTypeId")}
                  description={
                    propertyTypesQuery.isError
                      ? t("catalogUnavailable")
                      : propertyTypesQuery.data?.length === 0
                        ? t("propertyTypesUnavailable")
                        : undefined
                  }
                />
              </div>
              <div className="border-t border-border pt-5">
                <SectionHeading icon={MapPin} title={t("formSections.locationAndPrice")} />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormCombobox
                  control={form.control}
                  name="cityName"
                  label={t("city")}
                  requiredIndicator
                  options={citySelectionOptions}
                  placeholder={t("selectCity")}
                  emptyMessage={listingsT("noFilterOptions")}
                  onValueChange={() => {
                    form.setValue("localityId", "", { shouldDirty: true });
                    form.clearErrors("cityName");
                  }}
                />
                <div className="grid gap-2">
                  <FormCombobox
                    control={form.control}
                    name="localityId"
                    label={t("locality")}
                    options={localityOptions}
                    placeholder={t("selectLocality")}
                    emptyMessage={listingsT("noFilterOptions")}
                    readOnly={!cityName || localitiesQuery.isPending || localityOptions.length === 0}
                    labelAction={
                      localitiesQuery.isError ? (
                        <Button type="button" variant="ghost" size="sm" onClick={() => void localitiesQuery.refetch()}>
                          {t("retry")}
                        </Button>
                      ) : undefined
                    }
                    description={
                      localitiesQuery.isError
                        ? t("catalogUnavailable")
                        : localityOptions.length === 0
                          ? t("localitiesUnavailable")
                          : undefined
                    }
                  />
                  {selectedLocalityId && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="w-fit"
                      onClick={() => form.setValue("localityId", "", { shouldDirty: true })}
                    >
                      {t("clearLocality")}
                    </Button>
                  )}
                </div>
              </div>
              <FormTextarea
                control={form.control}
                name="address"
                label={t("privateAddress")}
                description={t("privateAddressNotice")}
                maxLength={2_000}
                rows={3}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <FormInput
                  control={form.control}
                  name="price"
                  label={t("price")}
                  inputMode="numeric"
                  placeholder={t("priceOnRequest")}
                />
                <FormSelect
                  control={form.control}
                  name="priceType"
                  label={t("priceBasis")}
                  options={["TOTAL", "MONTHLY", "YEARLY", "PER_UNIT", "PER_BED_MONTH", "PER_ROOM_MONTH"].map(
                    (value) => ({
                      value,
                      label: t(`priceTypes.${value}`),
                    }),
                  )}
                  placeholder={t("selectPriceBasis")}
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormInput control={form.control} name="areaValue" label={t("area")} inputMode="decimal" />
                <FormSelect
                  control={form.control}
                  name="areaUnit"
                  label={t("areaUnit")}
                  options={["SQFT", "SQYD", "SQM", "MARLA", "KANAL", "ACRE"].map((value) => ({
                    value,
                    label: listingsT(`areaUnits.${value}`),
                  }))}
                  placeholder={t("selectAreaUnit")}
                />
              </div>
              {(areaValue || areaUnit) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-fit"
                  onClick={() => {
                    form.setValue("areaValue", "", { shouldDirty: true });
                    form.setValue("areaUnit", "", { shouldDirty: true });
                    form.clearErrors(["areaValue", "areaUnit"]);
                  }}
                >
                  {t("clearArea")}
                </Button>
              )}
              <div className="border-t border-border pt-5">
                <SectionHeading icon={ListChecks} title={t("formSections.specifications")} />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormSelect
                  control={form.control}
                  name="areaBasis"
                  label={t("areaBasis")}
                  options={["CARPET", "BUILT_UP", "SUPER_BUILT_UP", "PLOT", "UNSPECIFIED"].map((value) => ({
                    value,
                    label: t(`areaBases.${value}`),
                  }))}
                  placeholder={t("selectAreaBasis")}
                />
                <FormField control={form.control} name="negotiable" label={t("negotiable")} group>
                  {({ field, fieldState, id }) => (
                    <div className="flex min-h-10 items-center gap-3">
                      <Checkbox
                        id={id}
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        onBlur={field.onBlur}
                        aria-invalid={fieldState.invalid}
                        aria-label={t("negotiableDescription")}
                      />
                      <span className="text-sm">{t("negotiableDescription")}</span>
                    </div>
                  )}
                </FormField>
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <FormInput
                  control={form.control}
                  name="bedrooms"
                  label={t("bedrooms")}
                  type="number"
                  min={0}
                  step={1}
                />
                <FormInput
                  control={form.control}
                  name="bathrooms"
                  label={t("bathrooms")}
                  type="number"
                  min={0}
                  step={1}
                />
                <FormSelect
                  control={form.control}
                  name="furnishing"
                  label={t("furnishing")}
                  options={[
                    { value: "UNFURNISHED", label: t("furnishingOptions.UNFURNISHED") },
                    { value: "SEMI_FURNISHED", label: t("furnishingOptions.SEMI_FURNISHED") },
                    { value: "FURNISHED", label: t("furnishingOptions.FURNISHED") },
                    { value: "NOT_APPLICABLE", label: t("furnishingOptions.NOT_APPLICABLE") },
                  ]}
                  placeholder={t("notSpecified")}
                />
              </div>
              {furnishing && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-fit"
                  onClick={() => form.setValue("furnishing", "", { shouldDirty: true })}
                >
                  {t("clearFurnishing")}
                </Button>
              )}
            </FieldGroup>
            {saveMutation.isError && (
              <Alert variant="destructive">
                <AlertDescription>
                  {apiValidationError ? t("serverValidationFailed") : t("requestFailed")}
                </AlertDescription>
              </Alert>
            )}
            {saveMutation.isSuccess && draft && (
              <Alert>
                <AlertDescription>{t("saved")}</AlertDescription>
              </Alert>
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => router.push("/seller/listings/drafts")}>
                {t("cancel")}
              </Button>
              <Button type="submit" size="lg" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? t("saving") : draft ? t("saveChanges") : t("createDraft")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <aside className="space-y-3" aria-label={t("photosTitle")}>
        {draft ? (
          <SellerDraftPhotos draftId={draft.id} title={draft.title} />
        ) : (
          <Alert>
            <AlertDescription>{t("saveDraftForPhotos")}</AlertDescription>
          </Alert>
        )}
        <p className="px-1 text-xs text-muted-foreground">
          {t("updatedAt", {
            date: draft ? new Date(draft.updatedAt).toLocaleDateString(locale) : t("notSavedYet"),
          })}
        </p>
      </aside>
    </div>
  );
}

function SectionHeading({ icon: Icon, title }: { icon: typeof Building2; title: string }) {
  return (
    <h3 className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      {title}
    </h3>
  );
}
