"use client";

import { useMemo, useState, type FormEvent } from "react";
import { State } from "country-state-city";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useQueryStates } from "nuqs";
import { Bookmark, MapPin, Search } from "lucide-react";
import { publicListingQuerySchema } from "@repo/contracts";
import { buttonVariants } from "@/components/ui/button";
import { getLocalities, getPropertyTypes, searchPublicListings } from "./lib/listing-api";
import { savedSearchHref, searchFilterErrors, toListingQueryInput, updateSearchFilter } from "./lib/discovery-search";
import {
  defaultFilters,
  isPurpose,
  searchParsers,
  type SearchFilters,
  type SearchFilterErrors,
} from "./lib/search-state";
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
  const servicesT = useTranslations("Services");
  const parsedQuery = useMemo(
    () => publicListingQuerySchema.safeParse(toListingQueryInput(urlFilters, 1)),
    [urlFilters],
  );
  const [filters, setFilters] = useState<SearchFilters>(() => ({
    ...urlFilters,
  }));
  const [validationError, setValidationError] = useState(false);
  const [filterErrors, setFilterErrors] = useState<SearchFilterErrors>(() =>
    parsedQuery.success ? {} : searchFilterErrors(parsedQuery.error.issues),
  );
  const activePurpose = isPurpose(filters.purpose) ? filters.purpose : undefined;
  const saveSearchLink = useMemo(() => savedSearchHref(urlFilters), [urlFilters]);

  const propertyTypesQuery = useQuery({
    queryKey: ["listing-property-types", activePurpose],
    queryFn: () => getPropertyTypes(activePurpose),
  });

  const catalogCity = filters.cityName.trim();
  const catalogState = filters.stateCode;
  const localitiesQuery = useQuery({
    queryKey: ["listing-localities", "IN", catalogState, catalogCity],
    queryFn: () => getLocalities({ countryCode: "IN", stateCode: catalogState, cityName: catalogCity }),
    enabled: Boolean(catalogState && catalogCity),
  });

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
    setFilters((current) => updateSearchFilter(current, key, value));
    setFilterErrors((current) => {
      const next = { ...current };
      delete next[key];
      if (key === "minPrice" || key === "maxPrice") {
        delete next.minPrice;
        delete next.maxPrice;
      }
      if (key === "minAreaSqm" || key === "maxAreaSqm") {
        delete next.minAreaSqm;
        delete next.maxAreaSqm;
      }
      return next;
    });
    setValidationError(false);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const candidate = publicListingQuerySchema.safeParse(toListingQueryInput(filters, 1));

    if (!candidate.success) {
      const errors = searchFilterErrors(candidate.error.issues);
      setFilterErrors(errors);
      setValidationError(Object.keys(errors).length === 0);
      return;
    }

    setValidationError(false);
    setFilterErrors({});
    void setUrlFilters({
      purpose: filters.purpose,
      propertyTypeId: filters.propertyTypeId,
      stateCode: filters.stateCode,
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
    setFilterErrors({});
  }

  const stateName =
    State.getStatesOfCountry("IN").find((state) => state.isoCode === urlFilters.stateCode)?.name ??
    urlFilters.stateCode;
  const locationLabel =
    urlFilters.cityName.trim() ||
    (urlFilters.stateCode === "PB"
      ? t("allPunjab")
      : urlFilters.stateCode
        ? t("allState", { state: stateName })
        : t("allStates"));

  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-11 lg:px-8">
        <section className="relative mb-8 grid gap-8 overflow-hidden border-y border-border/80 py-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.58fr)] lg:items-end lg:gap-12 lg:py-12">
          <div
            className="pointer-events-none absolute -right-16 -top-28 hidden size-80 rounded-full border border-primary/10 lg:block"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-4 -top-16 hidden size-56 rounded-full border border-primary/10 lg:block"
            aria-hidden="true"
          />
          <div className="relative space-y-4">
            <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">{t("eyebrow")}</p>
            <h1 className="max-w-3xl text-4xl leading-[1.04] font-semibold tracking-tight sm:text-5xl lg:text-[3.75rem]">
              {t("title")}
            </h1>
            <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              {t("description")}
            </p>
          </div>
          <div className="relative flex flex-col gap-4 border-l-2 border-primary/30 pl-5 lg:pb-1">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">{t("cityLabel")}</p>
              <p className="flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground">
                <MapPin className="size-4 text-primary" aria-hidden="true" />
                <span>{locationLabel}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/services" className={buttonVariants({ variant: "outline", size: "sm" })}>
                {servicesT("browse")}
              </Link>
              <Link
                href="/saved-listings"
                className={buttonVariants({
                  variant: "link",
                  size: "sm",
                  className: "h-auto min-h-9 px-1 font-semibold underline decoration-primary/50 underline-offset-4",
                })}
              >
                <Bookmark aria-hidden="true" />
                {t("savedListingsLink")}
              </Link>
              <Link
                href="/saved-searches"
                className={buttonVariants({
                  variant: "link",
                  size: "sm",
                  className: "h-auto min-h-9 px-1 font-semibold underline decoration-primary/50 underline-offset-4",
                })}
              >
                <Search aria-hidden="true" />
                {t("savedSearchesLink")}
              </Link>
              <Link href={saveSearchLink} className={buttonVariants({ size: "sm" })}>
                {t("saveSearch")}
              </Link>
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
            if (catalogState && catalogCity) {
              void localitiesQuery.refetch();
            }
          }}
          propertyTypes={propertyTypesQuery.data}
          localities={localitiesQuery.data}
          filterErrors={filterErrors}
          propertyTypesLoading={propertyTypesQuery.isPending}
          localitiesLoading={localitiesQuery.isPending}
          hasNoLocalities={localitiesQuery.isSuccess && localitiesQuery.data.length === 0}
          filterOptionsError={
            propertyTypesQuery.isError || (Boolean(catalogState && catalogCity) && localitiesQuery.isError)
          }
          validationError={validationError}
          isSearching={listingsQuery.isFetching && !listingsQuery.isFetchingNextPage}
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
