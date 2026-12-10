import type { SearchFilters } from "./search-state";

export function savedSearchHref(filters: SearchFilters): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value || key === "cityName") search.set(key, value);
  }
  return `/saved-searches?${search.toString()}`;
}

export function matchesLocality(option: { label: string; aliases?: string[] }, query: string): boolean {
  const normalizedQuery = query.normalize("NFC").toLocaleLowerCase();
  return [option.label, ...(option.aliases ?? [])].some((name) =>
    name.normalize("NFC").toLocaleLowerCase().includes(normalizedQuery),
  );
}
