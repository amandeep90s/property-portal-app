"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowDownUp, House, MapPin, TriangleAlert } from "lucide-react";
import type { PublicListingListResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { validSort } from "../lib/search-state";

type ListingResult = PublicListingListResponse["items"][number];

type ListingResultsProps = {
  items: ListingResult[];
  sort: string;
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
  hasNextPage: boolean;
  isLoadingNextPage: boolean;
  invalidFilters: boolean;
  onRetry: () => void;
  onLoadMore: () => void;
};

export function ListingResults({
  items,
  sort,
  isLoading,
  isSuccess,
  isError,
  hasNextPage,
  isLoadingNextPage,
  invalidFilters,
  onRetry,
  onLoadMore,
}: ListingResultsProps) {
  const t = useTranslations("Listings");
  const locale = useLocale();
  const resultCount = new Intl.NumberFormat(locale).format(items.length);

  function formatPrice(price: string | null) {
    return price === null
      ? t("priceOnRequest")
      : new Intl.NumberFormat(locale, {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0,
        }).format(BigInt(price));
  }

  return (
    <section aria-labelledby="listing-results-title" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 id="listing-results-title" className="text-2xl font-semibold">
            {t("resultsTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">{t("resultsCount", { count: resultCount })}</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <ArrowDownUp className="size-4" aria-hidden="true" />
          <span>{t(`sort.${validSort(sort)}`)}</span>
        </div>
      </div>

      {invalidFilters && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertDescription>{t("invalidFilters")}</AlertDescription>
        </Alert>
      )}

      {isLoading && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Card key={index}>
              <CardContent className="space-y-4 pt-4">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-8 w-1/3" />
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-5 w-20" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {isError && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{t("requestFailed")}</span>
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {isSuccess && items.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted">
              <House className="size-5 text-muted-foreground" aria-hidden="true" />
            </span>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">{t("empty")}</p>
          </CardContent>
        </Card>
      )}

      {items.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((listing) => (
            <ListingCard key={listing.id} listing={listing} formatPrice={formatPrice} />
          ))}
        </div>
      )}

      {hasNextPage && (
        <div className="flex justify-center pt-2">
          <Button type="button" variant="outline" size="lg" disabled={isLoadingNextPage} onClick={onLoadMore}>
            {isLoadingNextPage ? t("loading") : t("loadMore")}
          </Button>
        </div>
      )}
    </section>
  );
}

function ListingCard({
  listing,
  formatPrice,
}: {
  listing: ListingResult;
  formatPrice: (price: string | null) => string;
}) {
  const t = useTranslations("Listings");

  return (
    <Card className="h-full transition-shadow hover:shadow-md">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            {t(`purposes.${listing.purpose}`)}
          </span>
          <span className="text-xs text-muted-foreground">{listing.propertyType}</span>
        </div>
        <h3 className="text-lg leading-snug font-semibold">{listing.title}</h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          <span>{[listing.locality, listing.cityName].filter(Boolean).join(", ")}</span>
        </p>
      </CardHeader>
      <CardContent className="mt-auto space-y-4">
        <p className="text-xl font-semibold tracking-tight">{formatPrice(listing.price)}</p>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          {listing.areaValue && listing.areaUnit && (
            <span className="rounded-full border px-3 py-1.5">
              {listing.areaValue} {t(`areaUnits.${listing.areaUnit}`)}
            </span>
          )}
          {listing.bedrooms !== null && (
            <span className="rounded-full border px-3 py-1.5">{t("bedrooms", { count: listing.bedrooms })}</span>
          )}
          {listing.bathrooms !== null && (
            <span className="rounded-full border px-3 py-1.5">{t("bathrooms", { count: listing.bathrooms })}</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
