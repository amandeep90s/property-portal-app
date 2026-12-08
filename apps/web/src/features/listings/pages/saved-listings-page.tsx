"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { savedListingListResponseSchema, type SavedListingResponse } from "@repo/contracts";
import { ApiClientError } from "@repo/api-client";
import { ListingSummaryCard } from "@/features/listings/components/listing-summary-card";
import { listingsApiClient } from "@/features/listings/api-client";

export function SavedListingsPage() {
  const t = useTranslations("SavedListings");
  const [items, setItems] = useState<SavedListingResponse[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [signInRequired, setSignInRequired] = useState(false);

  const loadPage = useCallback(
    async (nextPage: number, append: boolean) => {
      setLoading(true);
      setError("");
      setSignInRequired(false);
      try {
        const response = await listingsApiClient.request(
          `/saved-listings?page=${nextPage}&pageSize=20`,
          savedListingListResponseSchema,
        );
        setItems((current) => (append ? [...current, ...response.items] : response.items));
        setPage(response.page);
        setHasMore(response.hasMore);
      } catch (requestError: unknown) {
        setSignInRequired(requestError instanceof ApiClientError && requestError.status === 401);
        setError(requestError instanceof Error ? requestError.message : t("requestFailed"));
      } finally {
        setLoading(false);
      }
    },
    [t],
  );

  useEffect(() => {
    void (async () => {
      try {
        const response = await listingsApiClient.request(
          "/saved-listings?page=1&pageSize=20",
          savedListingListResponseSchema,
        );
        setItems(response.items);
        setPage(response.page);
        setHasMore(response.hasMore);
      } catch (requestError: unknown) {
        setSignInRequired(requestError instanceof ApiClientError && requestError.status === 401);
        setError(requestError instanceof Error ? requestError.message : t("requestFailed"));
      } finally {
        setLoading(false);
      }
    })();
  }, [t]);

  async function removeListing(listingId: string) {
    setRemovingId(listingId);
    setError("");
    setSignInRequired(false);
    try {
      await listingsApiClient.requestNoContent(`/saved-listings/${listingId}`, { method: "DELETE" });
      setItems((current) => current.filter((item) => item.listing.id !== listingId));
    } catch (requestError: unknown) {
      setSignInRequired(requestError instanceof ApiClientError && requestError.status === 401);
      setError(requestError instanceof Error ? requestError.message : t("requestFailed"));
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className="space-y-6 p-5 sm:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{t("eyebrow")}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <Link className="text-sm font-medium text-primary underline-offset-4 hover:underline" href="/properties">
          {t("browseLink")}
        </Link>
      </header>

      {error && (
        <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          <p>{signInRequired ? t("signInRequired") : error}</p>
          {signInRequired && (
            <Link className="mt-2 inline-block font-medium underline" href="/login">
              {t("signIn")}
            </Link>
          )}
        </div>
      )}

      {items.length === 0 && !loading && !error ? (
        <p className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <ListingSummaryCard key={item.listing.id} listing={item.listing}>
              <button
                className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                disabled={removingId === item.listing.id}
                onClick={() => void removeListing(item.listing.id)}
                type="button"
              >
                {removingId === item.listing.id ? t("removing") : t("remove")}
              </button>
            </ListingSummaryCard>
          ))}
        </div>
      )}

      {loading && (
        <p className="text-center text-sm text-muted-foreground" role="status">
          {t("loading")}
        </p>
      )}
      {hasMore && (
        <div className="text-center">
          <button
            className="rounded-lg border bg-card px-4 py-2 text-sm font-medium disabled:opacity-60"
            disabled={loading}
            onClick={() => void loadPage(page + 1, true)}
            type="button"
          >
            {loading ? t("loading") : t("loadMore")}
          </button>
        </div>
      )}
    </section>
  );
}
