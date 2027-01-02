"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";

import { Input } from "@/components/ui/input";

export function SellerListToolbar({
  query,
  onQueryChange,
  sort,
  onSortChange,
  sortOptions,
  total,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  sort: string;
  onSortChange: (value: string) => void;
  sortOptions: Array<{ value: string; label: string }>;
  total: number;
}) {
  const t = useTranslations("SellerListControls");
  return (
    <section
      className="grid gap-3 rounded-xl border border-border/80 bg-card p-3 sm:grid-cols-[minmax(12rem,1fr)_13rem_auto] sm:items-center"
      aria-label={t("label")}
    >
      <label className="relative">
        <span className="sr-only">{t("searchLabel")}</span>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          className="pl-9"
          type="search"
          value={query}
          maxLength={120}
          placeholder={t("searchPlaceholder")}
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </label>
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="shrink-0">{t("sortLabel")}</span>
        <select
          className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value={sort}
          onChange={(event) => onSortChange(event.target.value)}
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
        {t("total", { count: total })}
      </p>
    </section>
  );
}
