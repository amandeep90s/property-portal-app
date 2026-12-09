"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import type { PublicListingListResponse } from "@repo/contracts";
import { ArrowDownUp, House, MapPin, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { formatListingPrice } from "../lib/format-price";
import { validSort } from "../lib/search-state";
import { SavedListingControl } from "./saved-listing-control";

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
    return formatListingPrice(price, locale, t("priceOnRequest"));
  }

  return (
    <section aria-labelledby="listing-results-title" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5">
        <div className="space-y-1">
          <h2 id="listing-results-title" className="text-2xl font-semibold tracking-tight">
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
        <div className="grid gap-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Card key={index} className="rounded-xl shadow-none">
              <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex-1 space-y-3">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-6 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <Skeleton className="h-7 w-32" />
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
        <div className="border-b border-border py-8">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <House aria-hidden="true" />
              </EmptyMedia>
              <EmptyDescription>{t("empty")}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      )}

      {items.length > 0 && (
        <div className="grid gap-3">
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
    <Card className="gap-0 rounded-xl border-border bg-card py-0 shadow-none">
      <CardContent className="flex flex-col gap-2 p-5 sm:px-6">
        <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{t(`purposes.${listing.purpose}`)}</Badge>
              <span className="text-sm text-muted-foreground">{listing.propertyType}</span>
            </div>
            <h3 className="text-lg leading-snug font-semibold tracking-tight">
              <Link
                href={`/listings/${encodeURIComponent(listing.slug)}`}
                className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                {listing.title}
              </Link>
            </h3>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              <span>{[listing.locality, listing.cityName].filter(Boolean).join(", ")}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 sm:min-w-52 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <p className="text-xl font-semibold tracking-tight text-primary">{formatPrice(listing.price)}</p>
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground sm:justify-end">
              {listing.areaValue && listing.areaUnit && (
                <Badge variant="outline">
                  {listing.areaValue} {t(`areaUnits.${listing.areaUnit}`)}
                </Badge>
              )}
              {listing.bedrooms !== null && (
                <Badge variant="outline">{t("bedrooms", { count: listing.bedrooms })}</Badge>
              )}
              {listing.bathrooms !== null && (
                <Badge variant="outline">{t("bathrooms", { count: listing.bathrooms })}</Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3 sm:justify-end">
          <SavedListingControl listingId={listing.id} />
          <Link
            href={`/listings/${encodeURIComponent(listing.slug)}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {t("viewListing")}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
