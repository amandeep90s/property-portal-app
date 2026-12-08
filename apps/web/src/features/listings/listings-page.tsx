"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useQueryStates } from "nuqs";
import { MapPin } from "lucide-react";
import { publicListingQuerySchema } from "@repo/contracts";
import { getLocalities, getPropertyTypes, searchPublicListings } from "./lib/listing-api";
import { defaultFilters, isPurpose, searchParsers, toListingQueryInput, type SearchFilters } from "./lib/search-state";
import { ListingResults } from "./components/listing-results";
import { ListingSearchForm } from "./components/listing-search-form";

export function ListingsPage() {
  const [urlFilters, setUrlFilters] = useQueryStates(searchParsers);

  return <ListingsPageContent key={JSON.stringify(urlFilters)} urlFilters={urlFilters} setUrlFilters={setUrlFilters} />;
}

interface ListingsPageContentProps {
  urlFilters: SearchFilters;
  setUrlFilters: (values: Partial<SearchFilters>) => void | Promise<unknown>;
}

function ListingsPageContent({ urlFilters, setUrlFilters }: ListingsPageContentProps) {
  const t = useTranslations("Listings");
  const [filters, setFilters] = useState<SearchFilters>(() => ({
    ...urlFilters,
  }));
  const [validationError, setValidationError] = useState(false);
  const activePurpose = isPurpose(filters.purpose) ? filters.purpose : undefined;

  const propertyTypesQuery = useQuery({
    queryKey: ["listing-property-types", activePurpose],
    queryFn: () => getPropertyTypes(activePurpose),
  });

  const [catalogCity, setCatalogCity] = useState(filters.cityName);
  useEffect(() => {
    const timeout = window.setTimeout(() => setCatalogCity(filters.cityName.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [filters.cityName]);

  const localitiesQuery = useQuery({
    queryKey: ["listing-localities", catalogCity],
    queryFn: () => getLocalities(catalogCity),
    enabled: catalogCity.toLowerCase() === "pathankot",
  });

  const parsedQuery = useMemo(
    () => publicListingQuerySchema.safeParse(toListingQueryInput(urlFilters, 1)),
    [urlFilters],
  );

  const listingsQuery = useInfiniteQuery({
    queryKey: ["public-listings", parsedQuery.success ? parsedQuery.data : urlFilters],
    queryFn: ({ pageParam }) => {
      if (!parsedQuery.success) {
        throw new Error("The listing search filters are invalid.");
      }
      return searchPublicListings({ ...parsedQuery.data, page: pageParam });
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    enabled: parsedQuery.success,
  });

  const listings = listingsQuery.data?.pages.flatMap((page) => page.items) ?? [];

  function updateFilter(key: keyof SearchFilters, value: string) {
    setFilters((current) => ({
      ...current,
      [key]: value,
      ...(key === "purpose" ? { propertyTypeId: "" } : {}),
      ...(key === "cityName" ? { localityId: "" } : {}),
    }));
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const candidate = publicListingQuerySchema.safeParse(toListingQueryInput(filters, 1));

    if (!candidate.success) {
      setValidationError(true);
      return;
    }

    setValidationError(false);
    void setUrlFilters({
      purpose: filters.purpose,
      propertyTypeId: filters.propertyTypeId,
      cityName: filters.cityName.trim(),
      localityId: filters.localityId,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      minAreaSqm: filters.minAreaSqm,
      maxAreaSqm: filters.maxAreaSqm,
      bedrooms: filters.bedrooms,
      sort: filters.sort,
    });
  }

  function clearSearch() {
    void setUrlFilters(defaultFilters);
    setFilters(defaultFilters);
    setValidationError(false);
  }

  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-muted/20">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <section className="relative mb-8 overflow-hidden rounded-3xl border border-border/70 bg-card px-6 py-8 shadow-sm sm:px-10 sm:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-2/5 bg-gradient-to-l from-muted/70 to-transparent lg:block"
          />
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="relative max-w-3xl space-y-3">
              <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">{t("eyebrow")}</p>
              <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl sm:leading-[1.08]">
                {t("title")}
              </h1>
              <p className="max-w-2xl text-base leading-7 text-muted-foreground">{t("description")}</p>
            </div>
            <div className="relative inline-flex w-fit items-center gap-2 rounded-full border border-border/80 bg-background/90 px-4 py-2.5 text-sm text-muted-foreground shadow-sm">
              <MapPin className="size-4" aria-hidden="true" />
              <span>{urlFilters.cityName || defaultFilters.cityName}</span>
            </div>
          </div>
        </section>

        <ListingSearchForm
          filters={filters}
          onChange={updateFilter}
          onSubmit={submitSearch}
          onClear={clearSearch}
          onRetryFilterOptions={() => {
            void propertyTypesQuery.refetch();
            if (catalogCity.toLowerCase() === "pathankot") {
              void localitiesQuery.refetch();
            }
          }}
          propertyTypes={propertyTypesQuery.data}
          localities={localitiesQuery.data}
          propertyTypesLoading={propertyTypesQuery.isPending}
          localitiesLoading={localitiesQuery.isPending}
          filterOptionsError={propertyTypesQuery.isError || localitiesQuery.isError}
          validationError={validationError}
        />

        <ListingResults
          items={listings}
          sort={parsedQuery.success ? parsedQuery.data.sort : urlFilters.sort}
          isLoading={parsedQuery.success && listingsQuery.isPending}
          isSuccess={parsedQuery.success && listingsQuery.isSuccess}
          isError={listingsQuery.isError}
          hasNextPage={parsedQuery.success && Boolean(listingsQuery.hasNextPage)}
          isLoadingNextPage={listingsQuery.isFetchingNextPage}
          invalidFilters={!parsedQuery.success}
          onRetry={() => void listingsQuery.refetch()}
          onLoadMore={() => void listingsQuery.fetchNextPage()}
        />
      </div>
    </main>
  );
}
