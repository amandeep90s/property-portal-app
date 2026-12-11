"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";

type FilterOption = {
  value: string;
  label: string;
};

function FilterCombobox({
  label,
  name,
  options,
  value,
  emptyMessage,
  onValueChange,
}: {
  label: string;
  name: "categoryId" | "localityId";
  options: FilterOption[];
  value: string;
  emptyMessage: string;
  onValueChange: (value: string) => void;
}) {
  const id = useId();

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <input type="hidden" name={name} value={value} disabled={!value} />
      <Combobox<FilterOption>
        items={options}
        value={options.find((option) => option.value === value) ?? null}
        onValueChange={(option) => onValueChange(option?.value ?? "")}
        itemToStringLabel={(option) => option.label}
        isItemEqualToValue={(left, right) => left.value === right.value}
      >
        <ComboboxInput id={id} className="w-full" />
        <ComboboxContent>
          <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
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

export function ServiceListFilters({
  categoryId,
  localityId,
  categories,
  localities,
}: {
  categoryId?: string;
  localityId?: string;
  categories: Array<{ id: string; name: string }>;
  localities: Array<{ id: string; name: string }>;
}) {
  const t = useTranslations("Services");
  const [selectedCategoryId, setSelectedCategoryId] = useState(categoryId ?? "");
  const [selectedLocalityId, setSelectedLocalityId] = useState(localityId ?? "");
  const categoryOptions = [
    { value: "", label: t("allCategories") },
    ...categories.map((category) => ({ value: category.id, label: category.name })),
  ];
  const localityOptions = [
    { value: "", label: t("allLocalities") },
    ...localities.map((locality) => ({ value: locality.id, label: locality.name })),
  ];

  return (
    <form method="get" className="grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-[1fr_1fr_auto]">
      <FilterCombobox
        label={t("categoryFilter")}
        name="categoryId"
        options={categoryOptions}
        value={selectedCategoryId}
        emptyMessage={t("noFilterOptions")}
        onValueChange={setSelectedCategoryId}
      />
      <FilterCombobox
        label={t("localityFilter")}
        name="localityId"
        options={localityOptions}
        value={selectedLocalityId}
        emptyMessage={t("noFilterOptions")}
        onValueChange={setSelectedLocalityId}
      />
      <div className="flex flex-wrap items-end gap-2">
        <Link href="/services" className={buttonVariants({ variant: "outline" })}>
          {t("clearFilters")}
        </Link>
        <Button type="submit" className="self-end">
          {t("applyFilters")}
        </Button>
      </div>
    </form>
  );
}
