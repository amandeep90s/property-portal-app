"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ApiClientError } from "@repo/api-client";
import {
  publicListingListResponseSchema,
  publicListingQuerySchema,
  savedListingInputSchema,
  savedListingResponseSchema,
  type PublicListingSummary,
} from "@repo/contracts";
import { ListingSummaryCard } from "@/features/listings/components/listing-summary-card";
import { listingsApiClient } from "@/features/listings/api-client";

type Filters = {
  purpose: string;
  cityName: string;
  minPrice: string;
  maxPrice: string;
};

const emptyFilters: Filters = { purpose: "", cityName: "", minPrice: "", maxPrice: "" };

function listingQuery(filters: Filters, page: number) {
  return publicListingQuerySchema.safeParse({
    page,
    pageSize: 20,
    sort: "newest",
    purpose: filters.purpose || undefined,
    cityName: filters.cityName || undefined,
    minPrice: filters.minPrice || undefined,
    maxPrice: filters.maxPrice || undefined,
  });
}

export function PublicListingsPage() {
  const t = useTranslations("Listings");
  const [filters, setFilters] = useState(emptyFilters);
  const [listings, setListings] = useState<PublicListingSummary[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [signInPrompt, setSignInPrompt] = useState(false);

  const loadListings = useCallback(
    async (nextFilters: Filters, nextPage: number, append: boolean) => {
      const parsedQuery = listingQuery(nextFilters, nextPage);
      if (!parsedQuery.success) {
        setError(t("invalidFilters"));
        setLoading(false);
        return;
      }

      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(parsedQuery.data)) {
        if (value !== undefined) params.set(key, String(value));
      }

      setLoading(true);
      setError("");
      try {
        const response = await listingsApiClient.request(
          `/listings?${params.toString()}`,
          publicListingListResponseSchema,
        );
        setListings((current) => (append ? [...current, ...response.items] : response.items));
        setPage(response.page);
        setHasMore(response.hasMore);
      } catch (requestError: unknown) {
        setError(requestError instanceof Error ? requestError.message : t("requestFailed"));
      } finally {
        setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    void (async () => {
      const parsedQuery = listingQuery(emptyFilters, 1);
      if (!parsedQuery.success) {
        setError(t("invalidFilters"));
        setLoading(false);
        return;
      }

      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(parsedQuery.data)) {
        if (value !== undefined) params.set(key, String(value));
      }

      try {
        const response = await listingsApiClient.request(
          `/listings?${params.toString()}`,
          publicListingListResponseSchema,
        );
        setListings(response.items);
        setPage(response.page);
        setHasMore(response.hasMore);
      } catch (requestError: unknown) {
        setError(requestError instanceof Error ? requestError.message : t("requestFailed"));
      } finally {
        setLoading(false);
      }
    })();
  }, [t]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void loadListings(filters, 1, false);
  }

  async function saveListing(listingId: string) {
    const parsedInput = savedListingInputSchema.safeParse({ listingId });
    if (!parsedInput.success) {
      setActionMessage(t("requestFailed"));
      return;
    }

    setSavingId(listingId);
    setActionMessage("");
    setSignInPrompt(false);
    try {
      await listingsApiClient.request("/saved-listings", savedListingResponseSchema, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedInput.data),
      });
      setSavedIds((current) => new Set(current).add(listingId));
      setActionMessage(t("saved"));
    } catch (requestError: unknown) {
      setSignInPrompt(requestError instanceof ApiClientError && requestError.status === 401);
      setActionMessage(
        requestError instanceof ApiClientError && requestError.status === 401
          ? t("signInRequired")
          : requestError instanceof Error
            ? requestError.message
            : t("requestFailed"),
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="space-y-6 p-5 sm:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{t("eyebrow")}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <div className="flex gap-4">
          <Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" href="/saved-listings">
            {t("savedListingsLink")}
          </Link>
          <Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" href="/saved-searches">
            {t("savedSearchesLink")}
          </Link>
        </div>
      </header>

      <form className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5" onSubmit={submitSearch}>
        <label className="space-y-1 text-sm">
          <span className="font-medium">{t("purposeLabel")}</span>
          <select
            className="h-10 w-full rounded-lg border bg-background px-3"
            onChange={(event) => setFilters({ ...filters, purpose: event.target.value })}
            value={filters.purpose}
          >
            <option value="">{t("anyPurpose")}</option>
            <option value="SALE">{t("purposes.SALE")}</option>
            <option value="RENT">{t("purposes.RENT")}</option>
            <option value="LEASE">{t("purposes.LEASE")}</option>
            <option value="PG">{t("purposes.PG")}</option>
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">{t("cityLabel")}</span>
          <input
            className="h-10 w-full rounded-lg border bg-background px-3"
            maxLength={120}
            onChange={(event) => setFilters({ ...filters, cityName: event.target.value })}
            value={filters.cityName}
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">{t("minPriceLabel")}</span>
          <input
            className="h-10 w-full rounded-lg border bg-background px-3"
            inputMode="numeric"
            onChange={(event) => setFilters({ ...filters, minPrice: event.target.value })}
            value={filters.minPrice}
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">{t("maxPriceLabel")}</span>
          <input
            className="h-10 w-full rounded-lg border bg-background px-3"
            inputMode="numeric"
            onChange={(event) => setFilters({ ...filters, maxPrice: event.target.value })}
            value={filters.maxPrice}
          />
        </label>
        <button
          className="h-10 self-end rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60"
          disabled={loading}
          type="submit"
        >
          {loading ? t("loading") : t("search")}
        </button>
      </form>

      {error && (
        <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      {actionMessage && (
        <p className="rounded-lg bg-muted p-3 text-sm" role="status">
          {actionMessage}
          {signInPrompt && (
            <>
              {" "}
              <Link className="font-medium underline" href="/login">
                {t("signIn")}
              </Link>
            </>
          )}
        </p>
      )}

      {listings.length === 0 && !loading ? (
        <p className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <div className="space-y-3">
          {listings.map((listing) => (
            <ListingSummaryCard key={listing.id} listing={listing}>
              <button
                className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                disabled={savingId === listing.id || savedIds.has(listing.id)}
                onClick={() => void saveListing(listing.id)}
                type="button"
              >
                {savedIds.has(listing.id) ? t("alreadySaved") : savingId === listing.id ? t("saving") : t("save")}
              </button>
            </ListingSummaryCard>
          ))}
        </div>
      )}

      {loading && listings.length === 0 && (
        <p className="text-center text-sm text-muted-foreground" role="status">
          {t("loading")}
        </p>
      )}

      {hasMore && (
        <div className="text-center">
          <button
            className="rounded-lg border bg-card px-4 py-2 text-sm font-medium disabled:opacity-60"
            disabled={loading}
            onClick={() => void loadListings(filters, page + 1, true)}
            type="button"
          >
            {loading ? t("loading") : t("loadMore")}
          </button>
        </div>
      )}
    </section>
  );
}
