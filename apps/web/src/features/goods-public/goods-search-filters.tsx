"use client";

import { City, State } from "country-state-city";
import { useTranslations } from "next-intl";
import { parseAsString, useQueryStates } from "nuqs";
import { useMemo, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";

import { goodsCategorySchema, goodsPublicListQuerySchema } from "@repo/contracts";
import { FormCombobox } from "@/components/form/form-combobox";
import { FormInput } from "@/components/form/form-input";
import { FilterDrawer } from "@/components/marketplace/filter-drawer";
import { Button } from "@/components/ui/button";
import { useIsCompactViewport } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

import {
  defaultGoodsSearchValues,
  goodsFilterKeys,
  goodsSearchInput,
  type GoodsSearchValues,
  goodsSearchValues,
} from "./lib/goods-search";

const parsers = {
  q: parseAsString.withDefault(""),
  category: parseAsString.withDefault(""),
  offerType: parseAsString.withDefault(""),
  rentalPeriod: parseAsString.withDefault(""),
  condition: parseAsString.withDefault(""),
  stateCode: parseAsString,
  cityName: parseAsString,
  minPriceInr: parseAsString.withDefault(""),
  maxPriceInr: parseAsString.withDefault(""),
  makeOrBrand: parseAsString.withDefault(""),
  model: parseAsString.withDefault(""),
  powerType: parseAsString.withDefault(""),
  minYear: parseAsString.withDefault(""),
  maxYear: parseAsString.withDefault(""),
  maxMileageKm: parseAsString.withDefault(""),
  sort: parseAsString.withDefault("NEWEST"),
  page: parseAsString,
};
const clearedFilters: GoodsSearchValues = { ...defaultGoodsSearchValues, stateCode: "", cityName: "" };
const rentalPeriods = ["DAY", "WEEK", "MONTH"] as const;

export function GoodsSearchFilters() {
  const t = useTranslations("GoodsPublic");
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useQueryStates(parsers, { shallow: false, history: "push", startTransition });
  const values = goodsSearchValues(query);
  const isCompact = useIsCompactViewport();
  const activeFilterCount = countActiveGoodsFilters(values);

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
          {(close) => (
            <GoodsSearchForm
              key={JSON.stringify(query)}
              values={values}
              pending={pending}
              inDrawer
              onApply={(next) => {
                void setQuery({ ...next, page: null });
                close();
              }}
              onClear={() => {
                void setQuery({ ...clearedFilters, page: null });
                close();
              }}
            />
          )}
        </FilterDrawer>
      </div>
    );
  }

  return (
    <div className="hidden lg:block">
      <GoodsSearchForm
        key={JSON.stringify(query)}
        values={values}
        pending={pending}
        onApply={(next) => void setQuery({ ...next, page: null })}
        onClear={() => void setQuery({ ...clearedFilters, page: null })}
      />
    </div>
  );
}

function countActiveGoodsFilters(values: GoodsSearchValues) {
  const changedFields = goodsFilterKeys.filter((key) => {
    if (key === "sort" || key === "stateCode" || key === "cityName") return false;
    return values[key] !== defaultGoodsSearchValues[key];
  }).length;
  const locationChanged =
    values.stateCode !== defaultGoodsSearchValues.stateCode || values.cityName !== defaultGoodsSearchValues.cityName;

  return changedFields + (locationChanged ? 1 : 0);
}

function GoodsSearchForm({
  values,
  pending,
  onApply,
  onClear,
  inDrawer = false,
}: {
  values: GoodsSearchValues;
  pending: boolean;
  onApply: (values: GoodsSearchValues) => void;
  onClear: () => void;
  inDrawer?: boolean;
}) {
  const t = useTranslations("GoodsPublic");
  const optionsT = useTranslations("Combobox");
  const form = useForm<GoodsSearchValues>({ defaultValues: values });
  const stateCode = useWatch({ control: form.control, name: "stateCode" });
  const cityName = useWatch({ control: form.control, name: "cityName" });
  const states = useMemo(() => State.getStatesOfCountry("IN"), []);
  const cities = useMemo(() => City.getCitiesOfState("IN", stateCode), [stateCode]);
  const stateOptions = useMemo(() => {
    const options = states.map((state) => ({ value: state.isoCode, label: state.name }));
    return stateCode && !options.some((option) => option.value === stateCode)
      ? [{ value: stateCode, label: stateCode }, ...options]
      : options;
  }, [stateCode, states]);
  const cityOptions = useMemo(() => {
    const options = [...new Set(cities.map((city) => city.name))].map((city) => ({ value: city, label: city }));
    return cityName && !options.some((option) => option.value === cityName)
      ? [{ value: cityName, label: cityName }, ...options]
      : options;
  }, [cities, cityName]);
  const fields: Array<{
    name: keyof GoodsSearchValues;
    label: string;
    maxLength?: number;
    inputMode?: "numeric";
  }> = [
    { name: "minPriceInr", label: t("minPrice"), maxLength: 19, inputMode: "numeric" },
    { name: "maxPriceInr", label: t("maxPrice"), maxLength: 19, inputMode: "numeric" },
    { name: "condition", label: t("condition"), maxLength: 120 },
    { name: "makeOrBrand", label: t("makeOrBrand"), maxLength: 120 },
    { name: "model", label: t("model"), maxLength: 120 },
    { name: "powerType", label: t("powerType"), maxLength: 120 },
    { name: "minYear", label: t("minYear"), maxLength: 4, inputMode: "numeric" },
    { name: "maxYear", label: t("maxYear"), maxLength: 4, inputMode: "numeric" },
    { name: "maxMileageKm", label: t("maxMileageKm"), inputMode: "numeric" },
  ];

  function submit(next: GoodsSearchValues) {
    if (pending) return;
    form.clearErrors();
    if (!goodsPublicListQuerySchema.safeParse(goodsSearchInput(next)).success) {
      form.setError("root", { message: t("invalidFilters") });
      return;
    }
    const applied = {
      ...next,
      q: next.q.trim(),
      cityName: next.cityName.trim(),
      condition: next.condition.trim(),
      makeOrBrand: next.makeOrBrand.trim(),
      model: next.model.trim(),
      powerType: next.powerType.trim(),
    };
    form.reset(applied);
    onApply(applied);
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={form.handleSubmit(submit)}
      aria-busy={pending}
      className={cn(
        "grid gap-5",
        inDrawer
          ? "sm:grid-cols-2"
          : "rounded-2xl border border-border bg-card p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4",
      )}
    >
      <div className="sm:col-span-2 lg:col-span-4">
        <FormInput
          control={form.control}
          name="q"
          label={t("keyword")}
          placeholder={t("keywordPlaceholder")}
          description={t("keywordHelp")}
          maxLength={120}
          readOnly={pending}
        />
      </div>
      <FormCombobox
        control={form.control}
        name="category"
        label={t("category")}
        placeholder={t("allCategories")}
        emptyMessage={optionsT("noOptions")}
        readOnly={pending}
        options={[
          { value: "", label: t("allCategories") },
          ...goodsCategorySchema.options.map((value) => ({ value, label: t(`categories.${value}`) })),
        ]}
      />
      <FormCombobox
        control={form.control}
        name="offerType"
        label={t("offerType")}
        placeholder={t("allOffers")}
        emptyMessage={optionsT("noOptions")}
        readOnly={pending}
        options={[
          { value: "", label: t("allOffers") },
          { value: "SALE", label: t("forSale") },
          { value: "RENT", label: t("forRent") },
        ]}
      />
      <FormCombobox
        control={form.control}
        name="rentalPeriod"
        label={t("rentalPeriod")}
        placeholder={t("allPeriods")}
        emptyMessage={optionsT("noOptions")}
        readOnly={pending}
        options={[
          { value: "", label: t("allPeriods") },
          ...rentalPeriods.map((value) => ({ value, label: t(`periods.${value}`) })),
        ]}
      />
      <FormCombobox
        control={form.control}
        name="stateCode"
        label={t("stateCode")}
        placeholder={t("allStates")}
        emptyMessage={optionsT("noOptions")}
        readOnly={pending}
        emptyValueAsPlaceholder
        autoHighlight
        prioritizeExactMatches
        onValueChange={() => form.setValue("cityName", "")}
        options={[{ value: "", label: t("allStates") }, ...stateOptions]}
      />
      <FormCombobox
        control={form.control}
        name="cityName"
        label={t("city")}
        placeholder={t("allCities")}
        emptyMessage={optionsT("noOptions")}
        readOnly={pending || !stateCode}
        emptyValueAsPlaceholder
        autoHighlight
        prioritizeExactMatches
        options={[{ value: "", label: t("allCities") }, ...cityOptions]}
      />
      {fields.map((field) => (
        <FormInput key={field.name} control={form.control} {...field} readOnly={pending} />
      ))}
      <FormCombobox
        control={form.control}
        name="sort"
        label={t("sort")}
        placeholder={t("newest")}
        emptyMessage={optionsT("noOptions")}
        readOnly={pending}
        options={[
          { value: "NEWEST", label: t("newest") },
          { value: "PRICE_ASC", label: t("priceAscending") },
          { value: "PRICE_DESC", label: t("priceDescending") },
        ]}
      />
      <p className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-4">{t("filterHelp")}</p>
      {form.formState.errors.root && (
        <p role="alert" className="text-sm text-destructive sm:col-span-2 lg:col-span-4">
          {form.formState.errors.root.message}
        </p>
      )}
      <div className="flex flex-wrap gap-2 border-t border-border pt-5 sm:col-span-2 lg:col-span-4">
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => {
            form.reset(clearedFilters);
            onClear();
          }}
        >
          {t("clear")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? t("loading") : t("apply")}
        </Button>
      </div>
    </form>
  );
}
