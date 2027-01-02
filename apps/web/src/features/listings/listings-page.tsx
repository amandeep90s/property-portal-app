"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Bookmark, MapPin, Search } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useQueryStates } from "nuqs";
import { type SubmitEvent, useMemo, useRef, useState } from "react";

import { type PublicListingListResponse, publicListingQuerySchema } from "@repo/contracts";
import { buttonVariants } from "@/components/ui/button";
import { useGeoStates } from "@/features/locations/lib/use-geo-options";

import { ListingResults } from "./components/listing-results";
import { ListingSearchForm } from "./components/listing-search-form";
import { PublicPageLayout } from "./components/public-page-layout";
import { savedSearchHref, searchFilterErrors, toListingQueryInput, updateSearchFilter } from "./lib/discovery-search";
import { getLocalities, getPropertyTypes, searchPublicListings } from "./lib/listing-api";
import {
  defaultFilters,
  isPurpose,
  type SearchFilterErrors,
  type SearchFilters,
  searchParsers,
} from "./lib/search-state";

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
  const parsedQuery = useMemo(
    () => publicListingQuerySchema.safeParse(toListingQueryInput(urlFilters, 1)),
    [urlFilters],
  );
  const [filters, setFilters] = useState<SearchFilters>(() => ({
    ...urlFilters,
  }));
  const [validationError, setValidationError] = useState(false);
  const [additionalListingPages, setAdditionalListingPages] = useState<PublicListingListResponse[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const isLoadingMoreRef = useRef(false);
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

  const loadedPages = [...(listingsQuery.data?.pages ?? []), ...additionalListingPages];
  const listings = loadedPages.flatMap((page) => page.items);
  const lastLoadedPage = loadedPages.at(-1);
  const hasMoreListings = lastLoadedPage?.hasMore ?? Boolean(listingsQuery.hasNextPage);

  async function loadMoreListings() {
    if (!parsedQuery.success || !hasMoreListings || isLoadingMoreRef.current) return;

    isLoadingMoreRef.current = true;
    setIsLoadingMore(true);
    setLoadMoreError(false);
    try {
      const nextPage = (lastLoadedPage?.page ?? 0) + 1;
      const response = await searchPublicListings({ ...parsedQuery.data, page: nextPage });
      setAdditionalListingPages((current) => [...current, response]);
    } catch {
      setLoadMoreError(true);
    } finally {
      isLoadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }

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

  function submitSearch(event: SubmitEvent<HTMLFormElement>): boolean {
    event.preventDefault();
    const candidate = publicListingQuerySchema.safeParse(toListingQueryInput(filters, 1));

    if (!candidate.success) {
      const errors = searchFilterErrors(candidate.error.issues);
      setFilterErrors(errors);
      setValidationError(Object.keys(errors).length === 0);
      return false;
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
    return true;
  }

  function clearSearch() {
    void setUrlFilters(defaultFilters);
    setFilters(defaultFilters);
    setValidationError(false);
    setFilterErrors({});
  }

  const { options: states } = useGeoStates("IN");
  const stateName = states.find((state) => state.value === urlFilters.stateCode)?.label ?? urlFilters.stateCode;
  const locationLabel =
    urlFilters.cityName.trim() ||
    (urlFilters.stateCode === "PB"
      ? t("allPunjab")
      : urlFilters.stateCode
        ? t("allState", { state: stateName })
        : t("allStates"));

  return (
    <PublicPageLayout>
      <section className="grid gap-8 border-b border-border pb-8 sm:pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.58fr)] lg:items-end lg:gap-12">
        <div className="space-y-4">
          <p className="editorial-kicker text-primary">{t("eyebrow")}</p>
          <h1 className="max-w-3xl text-4xl leading-[1.04] font-medium tracking-tight sm:text-5xl lg:text-6xl">
            {t("title")}
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            {t("description")}
          </p>
        </div>
        <div className="flex flex-col gap-4 border-t border-border pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div className="space-y-1">
            <p className="editorial-kicker text-muted-foreground">{t("cityLabel")}</p>
            <p className="flex items-center gap-2 text-lg font-medium tracking-tight text-foreground">
              <MapPin className="size-4 text-primary" aria-hidden="true" />
              <span>{locationLabel}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/saved-listings"
              className={buttonVariants({
                variant: "link",
                size: "sm",
                className: "h-auto min-h-9 px-1 font-medium",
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
                className: "h-auto min-h-9 px-1 font-medium",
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
        appliedFilters={urlFilters}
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
        isRetryingFilterOptions={propertyTypesQuery.isFetching || localitiesQuery.isFetching}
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
        isError={listingsQuery.isError || loadMoreError}
        hasNextPage={parsedQuery.success && hasMoreListings}
        isLoadingNextPage={isLoadingMore}
        isRetrying={listingsQuery.isFetching || isLoadingMore}
        invalidFilters={!parsedQuery.success}
        onRetry={() => {
          if (loadMoreError) {
            void loadMoreListings();
          } else {
            void listingsQuery.refetch();
          }
        }}
        onLoadMore={() => void loadMoreListings()}
      />
    </PublicPageLayout>
  );
}
