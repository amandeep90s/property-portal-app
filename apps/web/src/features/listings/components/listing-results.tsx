"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowDownUp, House, MapPin, TriangleAlert } from "lucide-react";
import type { PublicListingListResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { validSort } from "../lib/search-state";
import { formatListingPrice } from "../lib/format-price";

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
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/70 pb-5">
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
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Card key={index}>
              <CardContent className="space-y-4">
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
          <CardContent>
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <House aria-hidden="true" />
                </EmptyMedia>
                <EmptyDescription>{t("empty")}</EmptyDescription>
              </EmptyHeader>
            </Empty>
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
    <Link
      href={`/listings/${encodeURIComponent(listing.slug)}`}
      aria-labelledby={`listing-${listing.id}-title`}
      className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <Card className="h-full gap-0 overflow-hidden rounded-2xl border-border/70 bg-card py-0 transition-[border-color,box-shadow,transform] duration-200 group-hover:-translate-y-0.5 group-hover:border-foreground/20 group-hover:shadow-md">
        <div className="relative flex h-40 items-center justify-center border-b border-border/70 bg-gradient-to-br from-muted/80 via-muted/40 to-background sm:h-44">
          <div
            aria-hidden="true"
            className="absolute inset-x-8 bottom-0 h-2/3 rounded-t-[3rem] border border-border/70 bg-background/35"
          />
          <div className="relative flex size-14 items-center justify-center rounded-2xl border border-border/80 bg-background/90 text-muted-foreground shadow-sm">
            <House className="size-6" aria-hidden="true" />
          </div>
        </div>
        <CardHeader className="gap-3 py-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{t(`purposes.${listing.purpose}`)}</Badge>
            <span className="text-xs text-muted-foreground">{listing.propertyType}</span>
          </div>
          <h3
            id={`listing-${listing.id}-title`}
            className="text-lg leading-snug font-semibold tracking-tight group-hover:underline"
          >
            {listing.title}
          </h3>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            <span>{[listing.locality, listing.cityName].filter(Boolean).join(", ")}</span>
          </p>
        </CardHeader>
        <CardContent className="mt-auto space-y-4 border-t border-border/70 bg-muted/15 py-5">
          <p className="text-xl font-semibold tracking-tight">{formatPrice(listing.price)}</p>
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            {listing.areaValue && listing.areaUnit && (
              <Badge variant="outline">
                {listing.areaValue} {t(`areaUnits.${listing.areaUnit}`)}
              </Badge>
            )}
            {listing.bedrooms !== null && <Badge variant="outline">{t("bedrooms", { count: listing.bedrooms })}</Badge>}
            {listing.bathrooms !== null && (
              <Badge variant="outline">{t("bathrooms", { count: listing.bathrooms })}</Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
