"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { City, State } from "country-state-city";
import { useTranslations } from "next-intl";
import { goodsCategorySchema } from "@repo/contracts";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { DEFAULT_GOODS_CITY_NAME, DEFAULT_GOODS_STATE_CODE } from "./lib/goods-search-locations";

type Option = { value: string; label: string };
type Filters = Record<string, string | undefined>;

function Choice({
  label,
  name,
  options,
  initial,
  value: controlledValue,
  onValueChange,
  includeEmpty = false,
  disabled = false,
}: {
  label: string;
  name: string;
  options: Option[];
  initial?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  includeEmpty?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const [localValue, setLocalValue] = useState(initial ?? "");
  const value = controlledValue ?? localValue;
  const empty = useTranslations("Combobox");
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <input type="hidden" name={name} value={value} disabled={!includeEmpty && !value} />
      <Combobox<Option>
        items={options}
        value={options.find((option) => option.value === value) ?? null}
        onValueChange={(option) => {
          const nextValue = option?.value ?? "";
          if (onValueChange) onValueChange(nextValue);
          else setLocalValue(nextValue);
        }}
        itemToStringLabel={(option) => option.label}
        isItemEqualToValue={(left, right) => left.value === right.value}
        disabled={disabled}
      >
        <ComboboxInput id={id} className="w-full" disabled={disabled} />
        <ComboboxContent>
          <ComboboxEmpty>{empty("noOptions")}</ComboboxEmpty>
          <ComboboxList>
            {(option: Option) => (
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

export function GoodsSearchFilters({ filters }: { filters: Filters }) {
  const t = useTranslations("GoodsPublic");
  const [stateCode, setStateCode] = useState(filters.stateCode ?? DEFAULT_GOODS_STATE_CODE);
  const [cityName, setCityName] = useState(filters.cityName ?? DEFAULT_GOODS_CITY_NAME);
  const states = useMemo(() => State.getStatesOfCountry("IN"), []);
  const cities = useMemo(() => City.getCitiesOfState("IN", stateCode), [stateCode]);
  const stateOptions = useMemo(() => {
    const options = states.map((state) => ({ value: state.isoCode, label: state.name }));
    return stateCode && !options.some((option) => option.value === stateCode)
      ? [{ value: stateCode, label: stateCode }, ...options]
      : options;
  }, [stateCode, states]);
  const cityOptions = useMemo(() => {
    const options = [...new Set(cities.map((city) => city.name))].map((city) => ({
      value: city,
      label: city,
    }));
    return cityName && !options.some((option) => option.value === cityName)
      ? [{ value: cityName, label: cityName }, ...options]
      : options;
  }, [cities, cityName]);
  const fields = [
    { name: "minPriceInr", label: t("minPrice"), maxLength: 19, inputMode: "numeric" as const },
    { name: "maxPriceInr", label: t("maxPrice"), maxLength: 19, inputMode: "numeric" as const },
    { name: "makeOrBrand", label: t("makeOrBrand"), maxLength: 120 },
    { name: "minYear", label: t("minYear"), maxLength: 4, inputMode: "numeric" as const },
    { name: "maxYear", label: t("maxYear"), maxLength: 4, inputMode: "numeric" as const },
    { name: "maxMileageKm", label: t("maxMileageKm"), maxLength: undefined, inputMode: "numeric" as const },
  ];
  return (
    <form method="get" className="grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-2 lg:grid-cols-4">
      <Choice
        label={t("category")}
        name="category"
        initial={filters.category}
        options={[
          { value: "", label: t("allCategories") },
          ...goodsCategorySchema.options.map((value) => ({ value, label: t(`categories.${value}`) })),
        ]}
      />
      <Choice
        label={t("offerType")}
        name="offerType"
        initial={filters.offerType}
        options={[
          { value: "", label: t("allOffers") },
          { value: "SALE", label: t("forSale") },
          { value: "RENT", label: t("forRent") },
        ]}
      />
      <Choice
        label={t("stateCode")}
        name="stateCode"
        value={stateCode}
        onValueChange={(value) => {
          setStateCode(value);
          setCityName("");
        }}
        includeEmpty
        options={[{ value: "", label: t("allStates") }, ...stateOptions]}
      />
      <Choice
        label={t("city")}
        name="cityName"
        value={cityName}
        onValueChange={setCityName}
        includeEmpty
        disabled={!stateCode}
        options={[{ value: "", label: t("allCities") }, ...cityOptions]}
      />
      {fields.map((field) => (
        <div key={field.name} className="grid gap-2">
          <Label htmlFor={`goods-${field.name}`}>{field.label}</Label>
          <Input
            id={`goods-${field.name}`}
            name={field.name}
            defaultValue={filters[field.name] ?? ""}
            maxLength={field.maxLength}
            inputMode={field.inputMode}
          />
        </div>
      ))}
      <Choice
        label={t("sort")}
        name="sort"
        initial={filters.sort ?? "NEWEST"}
        options={[
          { value: "NEWEST", label: t("newest") },
          { value: "PRICE_ASC", label: t("priceAscending") },
          { value: "PRICE_DESC", label: t("priceDescending") },
        ]}
      />
      <p className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-4">{t("filterHelp")}</p>
      <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
        <Link href="/goods?stateCode=&cityName=" className={buttonVariants({ variant: "outline" })}>
          {t("clear")}
        </Link>
        <Button type="submit">{t("apply")}</Button>
      </div>
    </form>
  );
}
