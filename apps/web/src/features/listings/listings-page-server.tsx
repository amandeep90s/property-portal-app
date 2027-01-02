import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";

import { publicListingQuerySchema } from "@repo/contracts";

import { toListingQueryInput } from "./lib/discovery-search";
import { defaultFilters, isPurpose, type SearchFilters } from "./lib/search-defaults";
import { getLocalities, getPropertyTypes, searchPublicListings } from "./lib/server-listing-api";
import { ListingsPage } from "./listings-page";

function firstParam(value: string | string[] | undefined, fallback: string): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return fallback;
}

function parseSearchFilters(params: Record<string, string | string[] | undefined>): SearchFilters {
  return {
    purpose: firstParam(params.purpose, defaultFilters.purpose),
    propertyTypeId: firstParam(params.propertyTypeId, defaultFilters.propertyTypeId),
    stateCode: firstParam(params.stateCode, defaultFilters.stateCode),
    cityName: firstParam(params.cityName, defaultFilters.cityName),
    localityId: firstParam(params.localityId, defaultFilters.localityId),
    minPrice: firstParam(params.minPrice, defaultFilters.minPrice),
    maxPrice: firstParam(params.maxPrice, defaultFilters.maxPrice),
    minAreaSqm: firstParam(params.minAreaSqm, defaultFilters.minAreaSqm),
    maxAreaSqm: firstParam(params.maxAreaSqm, defaultFilters.maxAreaSqm),
    bedrooms: firstParam(params.bedrooms, defaultFilters.bedrooms),
    sort: firstParam(params.sort, defaultFilters.sort),
  };
}

export async function ListingsPageServer({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const filters = parseSearchFilters(searchParams);
  const activePurpose = isPurpose(filters.purpose) ? filters.purpose : undefined;
  const catalogCity = filters.cityName.trim();
  const catalogState = filters.stateCode;
  const parsedQuery = publicListingQuerySchema.safeParse(toListingQueryInput(filters, 1));
  const queryClient = new QueryClient();

  const tasks: Promise<unknown>[] = [
    queryClient.prefetchQuery({
      queryKey: ["listing-property-types", activePurpose],
      queryFn: () => getPropertyTypes(activePurpose),
    }),
  ];

  if (catalogState && catalogCity) {
    tasks.push(
      queryClient.prefetchQuery({
        queryKey: ["listing-localities", "IN", catalogState, catalogCity],
        queryFn: () => getLocalities({ countryCode: "IN", stateCode: catalogState, cityName: catalogCity }),
      }),
    );
  }

  if (parsedQuery.success) {
    tasks.push(
      queryClient.prefetchInfiniteQuery({
        queryKey: ["public-listings", parsedQuery.data],
        queryFn: ({ pageParam }: { pageParam: number }) =>
          searchPublicListings({ ...parsedQuery.data, page: pageParam }),
        initialPageParam: 1,
        getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
      }),
    );
  }

  await Promise.allSettled(tasks);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ListingsPage />
    </HydrationBoundary>
  );
}
