"use client";

import { ArrowLeft, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import type { PublicSellerListingListResponse } from "@repo/contracts";
import { LoadMoreButton } from "@/components/load-more-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { unwrapApiAction } from "@/lib/api-action-result";

import { getPublicSellerListingsAction } from "../lib/listing-actions";
import { ListingCard } from "./listing-card";

export function SellerProfileListings({
  username,
  sellerName,
  initialPage,
  initialListings,
}: {
  username: string;
  sellerName: string;
  initialPage: number;
  initialListings: PublicSellerListingListResponse;
}) {
  const t = useTranslations("SellerProfile");
  const [page, setPage] = useState(initialPage);
  const [listings, setListings] = useState(initialListings);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  async function goToPage(nextPage: number) {
    if (isLoading || nextPage < 1 || (!listings.hasMore && nextPage > page)) return;

    setIsLoading(true);
    setHasError(false);
    try {
      const nextListings = unwrapApiAction(
        await getPublicSellerListingsAction(username, { page: nextPage, pageSize: listings.pageSize }),
      );
      setListings(nextListings);
      setPage(nextPage);
      const url = new URL(window.location.href);
      if (nextPage === 1) url.searchParams.delete("listingsPage");
      else url.searchParams.set("listingsPage", String(nextPage));
      window.history.replaceState(null, "", url);
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section
      id="seller-listings"
      aria-labelledby="seller-listings-heading"
      aria-busy={isLoading}
      className="scroll-mt-24 space-y-6 border-t border-border pt-7"
    >
      <div className="space-y-1">
        <h2 id="seller-listings-heading" className="text-2xl font-medium tracking-tight sm:text-3xl">
          {t("listingsHeading", { name: sellerName })}
        </h2>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {t("listingsCount", { count: listings.totalCount })}
        </p>
      </div>
      {hasError && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertDescription>{t("requestFailed")}</AlertDescription>
        </Alert>
      )}
      {listings.items.length === 0 ? (
        <div className="border-b border-border py-8">
          <p>{t(page === 1 ? "listingsEmpty" : "listingsEmptyPage")}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {listings.items.map((listing) => (
            <ListingCard key={listing.id} listing={listing} headingLevel="h3" />
          ))}
        </div>
      )}
      {(page > 1 || listings.hasMore) && (
        <nav
          aria-label={t("listingsPagination")}
          className="flex items-center justify-between gap-3 border-t border-border/70 pt-5"
        >
          {page > 1 ? (
            <Button type="button" variant="outline" disabled={isLoading} onClick={() => void goToPage(page - 1)}>
              <ArrowLeft aria-hidden="true" />
              {t("previousListingsPage")}
            </Button>
          ) : (
            <Button type="button" variant="outline" disabled>
              <ArrowLeft aria-hidden="true" />
              {t("previousListingsPage")}
            </Button>
          )}
          {listings.hasMore && (
            <LoadMoreButton
              label={t("nextListingsPage")}
              loadingLabel={t("loading")}
              isLoading={isLoading}
              onClick={() => void goToPage(page + 1)}
            />
          )}
        </nav>
      )}
    </section>
  );
}
