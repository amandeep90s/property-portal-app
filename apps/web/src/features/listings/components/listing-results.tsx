"use client";

import { ArrowDownUp, House, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

import type { PublicListingListResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

import { validSort } from "../lib/search-state";
import { ListingCard } from "./listing-card";
import { SavedListingControl } from "./saved-listing-control";

type ListingResult = PublicListingListResponse["items"][number];

type ListingResultsProps = {
  items: ListingResult[];
  sort: string;
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
  isRetrying: boolean;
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
  isRetrying,
  hasNextPage,
  isLoadingNextPage,
  invalidFilters,
  onRetry,
  onLoadMore,
}: ListingResultsProps) {
  const t = useTranslations("Listings");
  const locale = useLocale();
  const resultCount = new Intl.NumberFormat(locale).format(items.length);

  return (
    <section aria-labelledby="listing-results-title" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5">
        <div className="space-y-1">
          <h2 id="listing-results-title" className="text-2xl font-medium tracking-tight sm:text-3xl">
            {t("resultsTitle")}
          </h2>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {t("resultsCount", { count: resultCount })}
          </p>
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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Card key={index} className="gap-0 rounded-2xl border border-border/70 py-0 shadow-none ring-0">
              <Skeleton className="aspect-16/11 w-full rounded-none" />
              <CardContent className="flex flex-col gap-5 p-5">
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
            <Button type="button" variant="outline" size="sm" disabled={isRetrying} onClick={onRetry}>
              {isRetrying ? t("loading") : t("retry")}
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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              headingLevel="h3"
              actions={
                <>
                  <SavedListingControl listingId={listing.id} />
                  <Link
                    href={`/listings/${encodeURIComponent(listing.slug)}`}
                    className={buttonVariants({ size: "sm" })}
                  >
                    {t("viewListing")}
                  </Link>
                </>
              }
            />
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
