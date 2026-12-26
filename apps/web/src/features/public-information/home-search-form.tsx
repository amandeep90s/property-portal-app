"use client";

import { useQuery } from "@tanstack/react-query";
import { MapPin, Search, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";

import { publicListingQuerySchema } from "@repo/contracts";
import { FormCombobox } from "@/components/form/form-combobox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LocalityAvailabilityInfo } from "@/features/listings/components/locality-availability-info";
import { toListingQueryInput } from "@/features/listings/lib/discovery-search";
import { getLocalities, getPropertyTypes } from "@/features/listings/lib/listing-api";
import { listingSearchHref } from "@/features/listings/lib/listing-search-url";
import { defaultFilters, isPurpose, purposes } from "@/features/listings/lib/search-state";

type QuickSearch = { purpose: string; propertyTypeId: string; localityId: string };

export function HomeSearchForm() {
  const t = useTranslations("PublicPages");
  const listingsT = useTranslations("Listings");
  const router = useRouter();
  const [isNavigating, startTransition] = useTransition();
  const form = useForm<QuickSearch>({
    defaultValues: { purpose: "", propertyTypeId: "", localityId: "" },
  });
  const purpose = useWatch({ control: form.control, name: "purpose" });
  const activePurpose = isPurpose(purpose) ? purpose : undefined;
  const types = useQuery({
    queryKey: ["listing-property-types", activePurpose],
    queryFn: () => getPropertyTypes(activePurpose),
  });
  const localities = useQuery({
    queryKey: ["listing-localities", "IN", defaultFilters.stateCode, defaultFilters.cityName],
    queryFn: () =>
      getLocalities({
        countryCode: "IN",
        stateCode: defaultFilters.stateCode,
        cityName: defaultFilters.cityName,
      }),
  });
  const isRetryingFilterOptions = types.isFetching || localities.isFetching;

  function submit(values: QuickSearch) {
    if (isNavigating) return;
    form.clearErrors();
    const filters = { ...defaultFilters, ...values };
    if (!publicListingQuerySchema.safeParse(toListingQueryInput(filters, 1)).success) {
      form.setError("root", { message: listingsT("invalidFilters") });
      return;
    }
    startTransition(() => router.push(listingSearchHref(filters)));
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={form.handleSubmit(submit)}
      aria-label={t("searchTitle")}
      className="space-y-5 rounded-2xl border border-border bg-card p-5 ring-0 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="home-search-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
          {t("searchTitle")}
        </h2>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          {t("location")}
        </p>
      </div>
      <div className="grid items-end gap-4 md:grid-cols-3 xl:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
        <FormCombobox
          control={form.control}
          name="purpose"
          label={listingsT("purposeLabel")}
          placeholder={listingsT("anyPurpose")}
          emptyMessage={listingsT("noFilterOptions")}
          options={[
            { value: "", label: listingsT("anyPurpose") },
            ...purposes.map((value) => ({ value, label: listingsT(`purposes.${value}`) })),
          ]}
          disabled={isNavigating}
          onValueChange={() => {
            form.setValue("propertyTypeId", "");
            form.clearErrors();
          }}
        />
        <FormCombobox
          control={form.control}
          name="propertyTypeId"
          label={listingsT("propertyTypeLabel")}
          placeholder={types.isPending ? listingsT("loading") : listingsT("anyPropertyType")}
          emptyMessage={listingsT("noFilterOptions")}
          options={[
            { value: "", label: listingsT("anyPropertyType") },
            ...(types.data ?? []).map((type) => ({ value: type.id, label: type.name })),
          ]}
          readOnly={isNavigating || types.isPending || types.isError}
          onValueChange={() => form.clearErrors()}
        />
        <FormCombobox
          control={form.control}
          name="localityId"
          label={listingsT("localityLabel")}
          labelSuffix={
            localities.isSuccess && localities.data.length === 0 ? (
              <LocalityAvailabilityInfo
                label={listingsT("localityLabel")}
                description={listingsT("noLocalitiesAvailable")}
              />
            ) : undefined
          }
          placeholder={localities.isPending ? listingsT("loading") : listingsT("anyLocality")}
          emptyMessage={listingsT("noFilterOptions")}
          options={[
            { value: "", label: listingsT("anyLocality") },
            ...(localities.data ?? []).map((locality) => ({ value: locality.id, label: locality.name })),
          ]}
          readOnly={isNavigating || localities.isPending || localities.isError}
          onValueChange={() => form.clearErrors()}
        />
        <Button
          type="submit"
          disabled={isNavigating}
          className="h-auto min-h-11 whitespace-normal px-5 md:col-span-3 xl:col-span-1"
        >
          <Search aria-hidden="true" />
          {isNavigating ? listingsT("loading") : t("searchAction")}
        </Button>
      </div>
      {(types.isError || localities.isError) && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            {listingsT("filterOptionsFailed")}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isRetryingFilterOptions}
              onClick={() => {
                if (types.isError) void types.refetch();
                if (localities.isError) void localities.refetch();
              }}
            >
              {isRetryingFilterOptions ? listingsT("loading") : listingsT("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {form.formState.errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {form.formState.errors.root.message}
        </p>
      )}
      <p className="border-t border-border pt-4 text-sm leading-6 text-muted-foreground">{t("searchHelp")}</p>
    </form>
  );
}
