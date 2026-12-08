"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ApiClientError } from "@repo/api-client";
import {
  savedSearchCreateSchema,
  savedSearchCriteriaSchema,
  savedSearchListResponseSchema,
  savedSearchResponseSchema,
  savedSearchUpdateSchema,
  type SavedSearchResponse,
} from "@repo/contracts";
import { listingsApiClient } from "@/features/listings/api-client";

type SearchForm = {
  purpose: string;
  cityName: string;
  minPrice: string;
  maxPrice: string;
  bedrooms: string;
  sort: "newest" | "price_asc" | "price_desc";
  alertFrequency: "OFF" | "DAILY" | "WEEKLY";
};

const emptyForm: SearchForm = {
  purpose: "",
  cityName: "",
  minPrice: "",
  maxPrice: "",
  bedrooms: "",
  sort: "newest",
  alertFrequency: "OFF",
};

export function SavedSearchesPage() {
  const t = useTranslations("SavedSearches");
  const [items, setItems] = useState<SavedSearchResponse[]>([]);
  const [form, setForm] = useState<SearchForm>(emptyForm);
  const [editing, setEditing] = useState<SavedSearchResponse | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [signInRequired, setSignInRequired] = useState(false);

  const loadPage = useCallback(
    async (nextPage: number, append: boolean) => {
      setLoading(true);
      setError("");
      setSignInRequired(false);
      try {
        const response = await listingsApiClient.request(
          `/saved-searches?page=${nextPage}&pageSize=20`,
          savedSearchListResponseSchema,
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
          "/saved-searches?page=1&pageSize=20",
          savedSearchListResponseSchema,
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

  function beginEdit(item: SavedSearchResponse) {
    setEditing(item);
    setConfirmingDeleteId(null);
    setForm({
      purpose: item.criteria.purpose ?? "",
      cityName: item.criteria.cityName ?? "",
      minPrice: item.criteria.minPrice ?? "",
      maxPrice: item.criteria.maxPrice ?? "",
      bedrooms: item.criteria.bedrooms?.toString() ?? "",
      sort: item.criteria.sort,
      alertFrequency: item.alertFrequency,
    });
    setError("");
    setMessage("");
  }

  function cancelEdit() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSignInRequired(false);

    const parsedCriteria = savedSearchCriteriaSchema.safeParse({
      ...editing?.criteria,
      purpose: form.purpose || undefined,
      cityName: form.cityName.trim() || undefined,
      minPrice: form.minPrice || undefined,
      maxPrice: form.maxPrice || undefined,
      bedrooms: form.bedrooms === "" ? undefined : Number(form.bedrooms),
      sort: form.sort,
    });
    if (!parsedCriteria.success) {
      setError(t("invalidCriteria"));
      return;
    }

    const input = editing
      ? savedSearchUpdateSchema.safeParse({
          criteria: parsedCriteria.data,
          alertFrequency: form.alertFrequency,
        })
      : savedSearchCreateSchema.safeParse({
          criteria: parsedCriteria.data,
          alertFrequency: form.alertFrequency,
        });
    if (!input.success) {
      setError(t("invalidCriteria"));
      return;
    }

    setSubmitting(true);
    try {
      const savedSearch = await listingsApiClient.request(
        editing ? `/saved-searches/${editing.id}` : "/saved-searches",
        savedSearchResponseSchema,
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input.data),
        },
      );
      if (editing) {
        setItems((current) => current.map((item) => (item.id === savedSearch.id ? savedSearch : item)));
        setMessage(t("updated"));
      } else {
        setItems((current) => [savedSearch, ...current].slice(0, 20));
        setPage(1);
        setHasMore((current) => current || items.length >= 20);
        setMessage(t("created"));
      }
      setEditing(null);
      setForm(emptyForm);
    } catch (requestError: unknown) {
      setSignInRequired(requestError instanceof ApiClientError && requestError.status === 401);
      setError(requestError instanceof Error ? requestError.message : t("requestFailed"));
    } finally {
      setSubmitting(false);
    }
  }

  async function removeSearch(id: string) {
    setDeletingId(id);
    setError("");
    setMessage("");
    setSignInRequired(false);
    try {
      await listingsApiClient.requestNoContent(`/saved-searches/${id}`, { method: "DELETE" });
      setItems((current) => current.filter((item) => item.id !== id));
      setConfirmingDeleteId(null);
      if (editing?.id === id) cancelEdit();
      setMessage(t("deleted"));
    } catch (requestError: unknown) {
      setSignInRequired(requestError instanceof ApiClientError && requestError.status === 401);
      setError(requestError instanceof Error ? requestError.message : t("requestFailed"));
    } finally {
      setDeletingId(null);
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
      {message && (
        <p className="rounded-lg bg-muted p-3 text-sm" role="status">
          {message}
        </p>
      )}

      <form className="space-y-4 rounded-xl border bg-card p-5" onSubmit={submit}>
        <div>
          <h2 className="text-lg font-semibold">{editing ? t("editTitle") : t("newTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("alertDescription")}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1 text-sm">
            <span className="font-medium">{t("purposeLabel")}</span>
            <select
              className="h-10 w-full rounded-lg border bg-background px-3"
              onChange={(event) => setForm({ ...form, purpose: event.target.value })}
              value={form.purpose}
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
              onChange={(event) => setForm({ ...form, cityName: event.target.value })}
              value={form.cityName}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">{t("minPriceLabel")}</span>
            <input
              className="h-10 w-full rounded-lg border bg-background px-3"
              inputMode="numeric"
              onChange={(event) => setForm({ ...form, minPrice: event.target.value })}
              value={form.minPrice}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">{t("maxPriceLabel")}</span>
            <input
              className="h-10 w-full rounded-lg border bg-background px-3"
              inputMode="numeric"
              onChange={(event) => setForm({ ...form, maxPrice: event.target.value })}
              value={form.maxPrice}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">{t("bedroomsLabel")}</span>
            <input
              className="h-10 w-full rounded-lg border bg-background px-3"
              max={50}
              min={0}
              onChange={(event) => setForm({ ...form, bedrooms: event.target.value })}
              type="number"
              value={form.bedrooms}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">{t("sortLabel")}</span>
            <select
              className="h-10 w-full rounded-lg border bg-background px-3"
              onChange={(event) => {
                const value = event.target.value;
                if (value === "newest" || value === "price_asc" || value === "price_desc") {
                  setForm({ ...form, sort: value });
                }
              }}
              value={form.sort}
            >
              <option value="newest">{t("sort.newest")}</option>
              <option value="price_asc">{t("sort.price_asc")}</option>
              <option value="price_desc">{t("sort.price_desc")}</option>
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">{t("alertFrequencyLabel")}</span>
            <select
              className="h-10 w-full rounded-lg border bg-background px-3"
              onChange={(event) => {
                const value = event.target.value;
                if (value === "OFF" || value === "DAILY" || value === "WEEKLY") {
                  setForm({ ...form, alertFrequency: value });
                }
              }}
              value={form.alertFrequency}
            >
              <option value="OFF">{t("frequency.OFF")}</option>
              <option value="DAILY">{t("frequency.DAILY")}</option>
              <option value="WEEKLY">{t("frequency.WEEKLY")}</option>
            </select>
          </label>
        </div>
        <p className="text-sm text-muted-foreground">{t("filterRequired")}</p>
        <div className="flex flex-wrap gap-3">
          <button
            className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
            disabled={submitting}
            type="submit"
          >
            {submitting ? t("saving") : editing ? t("saveChanges") : t("create")}
          </button>
          {editing && (
            <button
              className="h-10 rounded-lg border px-4 text-sm font-medium"
              disabled={submitting}
              onClick={cancelEdit}
              type="button"
            >
              {t("cancelEdit")}
            </button>
          )}
        </div>
      </form>

      <div className="space-y-3">
        {items.map((item) => (
          <article className="space-y-4 rounded-xl border bg-card p-5" key={item.id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold">{t("searchSummary")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {[
                    item.criteria.purpose ? t(`purposes.${item.criteria.purpose}`) : null,
                    item.criteria.cityName,
                    item.criteria.minPrice ? t("minPriceSummary", { price: item.criteria.minPrice }) : null,
                    item.criteria.maxPrice ? t("maxPriceSummary", { price: item.criteria.maxPrice }) : null,
                    item.criteria.bedrooms !== undefined
                      ? t("bedroomsSummary", { count: item.criteria.bedrooms })
                      : null,
                    item.criteria.propertyTypeId ||
                    item.criteria.localityId ||
                    item.criteria.countryCode ||
                    item.criteria.stateCode
                      ? t("additionalFilters")
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="mt-2 text-sm">{t("alertStatus", { frequency: t(`frequency.${item.alertFrequency}`) })}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
                  onClick={() => beginEdit(item)}
                  type="button"
                >
                  {t("edit")}
                </button>
                <button
                  className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
                  onClick={() => setConfirmingDeleteId(confirmingDeleteId === item.id ? null : item.id)}
                  type="button"
                >
                  {t("delete")}
                </button>
              </div>
            </div>
            {confirmingDeleteId === item.id && (
              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted p-3 text-sm">
                <span>{t("confirmDelete")}</span>
                <button
                  className="font-medium text-destructive underline disabled:opacity-60"
                  disabled={deletingId === item.id}
                  onClick={() => void removeSearch(item.id)}
                  type="button"
                >
                  {deletingId === item.id ? t("deleting") : t("confirmDeleteAction")}
                </button>
                <button className="underline" onClick={() => setConfirmingDeleteId(null)} type="button">
                  {t("cancelDelete")}
                </button>
              </div>
            )}
          </article>
        ))}
        {items.length === 0 && !loading && !error && (
          <p className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">{t("empty")}</p>
        )}
      </div>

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
            {t("loadMore")}
          </button>
        </div>
      )}
    </section>
  );
}
