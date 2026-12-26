"use client";

import { useTranslations } from "next-intl";
import { parseAsString, useQueryStates } from "nuqs";
import { useTransition } from "react";
import { useForm } from "react-hook-form";

import { serviceListQuerySchema } from "@repo/contracts";
import { FormCombobox } from "@/components/form/form-combobox";
import { FilterDrawer } from "@/components/marketplace/filter-drawer";
import { Button } from "@/components/ui/button";
import { useIsCompactViewport } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

type Filters = { categoryId: string; localityId: string };
type Catalogs = {
  categories: Array<{ id: string; name: string }>;
  localities: Array<{ id: string; name: string }>;
};

const parsers = {
  categoryId: parseAsString.withDefault(""),
  localityId: parseAsString.withDefault(""),
  page: parseAsString,
};
const clearedFilters: Filters = { categoryId: "", localityId: "" };

export function ServiceListFilters(catalogs: Catalogs) {
  const t = useTranslations("Services");
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useQueryStates(parsers, { shallow: false, history: "push", startTransition });
  const values = { categoryId: query.categoryId, localityId: query.localityId };
  const isCompact = useIsCompactViewport();
  const activeFilterCount = Number(Boolean(values.categoryId)) + Number(Boolean(values.localityId));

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
            <ServiceFilterForm
              key={JSON.stringify(query)}
              {...catalogs}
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
      <ServiceFilterForm
        key={JSON.stringify(query)}
        {...catalogs}
        values={values}
        pending={pending}
        onApply={(next) => void setQuery({ ...next, page: null })}
        onClear={() => void setQuery({ ...clearedFilters, page: null })}
      />
    </div>
  );
}

function ServiceFilterForm({
  values,
  categories,
  localities,
  pending,
  onApply,
  onClear,
  inDrawer = false,
}: Catalogs & {
  values: Filters;
  pending: boolean;
  onApply: (values: Filters) => void;
  onClear: () => void;
  inDrawer?: boolean;
}) {
  const t = useTranslations("Services");
  const form = useForm<Filters>({ defaultValues: values });

  function submit(next: Filters) {
    if (pending) return;
    form.clearErrors();
    if (!serviceListQuerySchema.safeParse(next).success) {
      form.setError("root", { message: t("invalidFilters") });
      return;
    }
    onApply(next);
  }

  return (
    <form
      method="post"
      onSubmit={form.handleSubmit(submit)}
      aria-busy={pending}
      className={cn(
        "grid gap-5",
        inDrawer ? "sm:grid-cols-2" : "rounded-2xl border border-border bg-card p-5 sm:grid-cols-[1fr_1fr_auto] sm:p-6",
      )}
    >
      <FormCombobox
        control={form.control}
        name="categoryId"
        label={t("categoryFilter")}
        placeholder={t("allCategories")}
        emptyMessage={t("noFilterOptions")}
        readOnly={pending}
        emptyValueAsPlaceholder
        autoHighlight
        prioritizeExactMatches
        options={[
          { value: "", label: t("allCategories") },
          ...categories.map((category) => ({ value: category.id, label: category.name })),
        ]}
      />
      <FormCombobox
        control={form.control}
        name="localityId"
        label={t("localityFilter")}
        placeholder={t("allLocalities")}
        emptyMessage={t("noFilterOptions")}
        readOnly={pending}
        emptyValueAsPlaceholder
        autoHighlight
        prioritizeExactMatches
        options={[
          { value: "", label: t("allLocalities") },
          ...localities.map((locality) => ({ value: locality.id, label: locality.name })),
        ]}
      />
      {form.formState.errors.root && (
        <p role="alert" className={cn("text-sm text-destructive", inDrawer ? "sm:col-span-2" : "sm:col-span-3")}>
          {form.formState.errors.root.message}
        </p>
      )}
      <div
        className={cn(
          "flex gap-2",
          inDrawer
            ? "flex-col-reverse border-t border-border pt-5 sm:col-span-2 sm:flex-row sm:items-center sm:justify-end"
            : "flex-wrap items-end sm:border-l sm:border-border sm:pl-5",
        )}
      >
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => {
            form.reset(clearedFilters);
            onClear();
          }}
        >
          {t("clearFilters")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? t("loading") : t("applyFilters")}
        </Button>
      </div>
    </form>
  );
}
