"use client";

import Link from "next/link";
import { useId, useState } from "react";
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

type Option = { value: string; label: string };
type Filters = Record<string, string | undefined>;

function Choice({
  label,
  name,
  options,
  initial,
}: {
  label: string;
  name: string;
  options: Option[];
  initial?: string;
}) {
  const id = useId();
  const [value, setValue] = useState(initial ?? "");
  const empty = useTranslations("Combobox");
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <input type="hidden" name={name} value={value} disabled={!value} />
      <Combobox<Option>
        items={options}
        value={options.find((option) => option.value === value) ?? null}
        onValueChange={(option) => setValue(option?.value ?? "")}
        itemToStringLabel={(option) => option.label}
        isItemEqualToValue={(left, right) => left.value === right.value}
      >
        <ComboboxInput id={id} className="w-full" />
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
  const fields = [
    { name: "stateCode", label: t("stateCode"), maxLength: 12 },
    { name: "cityName", label: t("city"), maxLength: 120 },
    { name: "minPriceInr", label: t("minPrice"), maxLength: 19, inputMode: "numeric" as const },
    { name: "maxPriceInr", label: t("maxPrice"), maxLength: 19, inputMode: "numeric" as const },
    { name: "makeOrBrand", label: t("makeOrBrand"), maxLength: 120 },
    { name: "minYear", label: t("minYear"), maxLength: 4, inputMode: "numeric" as const },
    { name: "maxYear", label: t("maxYear"), maxLength: 4, inputMode: "numeric" as const },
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
        <Link href="/goods" className={buttonVariants({ variant: "outline" })}>
          {t("clear")}
        </Link>
        <Button type="submit">{t("apply")}</Button>
      </div>
    </form>
  );
}
