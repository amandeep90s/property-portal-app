"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, MapPin, Plus, Search, SlidersHorizontal, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useQueryStates } from "nuqs";
import { type ReactNode, useState } from "react";

import { ApiClientError } from "@repo/api-client";
import type { SavedSearchCreateInput, SavedSearchResponse, SavedSearchUpdateInput } from "@repo/contracts";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";
import { useGeoStates } from "@/features/locations/lib/use-geo-options";

import { SavedSearchForm } from "./components/saved-search-form";
import { savedItemsApi } from "./lib/saved-items-api";
import { searchParsers } from "./lib/search-state";

const pageSize = 20;

export function SavedSearchesPage() {
  const t = useTranslations("SavedSearches");
  const [filters] = useQueryStates(searchParsers);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [feedback, setFeedback] = useState<"created" | "updated" | null>(null);
  const sessionQuery = useAuthSessionQuery();
  const queryClient = useQueryClient();
  const searchesQuery = useInfiniteQuery({
    queryKey: ["saved-searches"],
    queryFn: ({ pageParam }) => savedItemsApi.getSearches({ page: pageParam, pageSize }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    enabled: Boolean(sessionQuery.data),
    retry: false,
  });
  const saveMutation = useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: SavedSearchCreateInput | SavedSearchUpdateInput }) =>
      id ? savedItemsApi.updateSearch(id, input) : savedItemsApi.createSearch(input),
    onSuccess: async (_search, variables) => {
      setEditingId(null);
      setIsCreating(false);
      setFeedback(variables.id ? "updated" : "created");
      await queryClient.invalidateQueries({ queryKey: ["saved-searches"] });
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => savedItemsApi.deleteSearch(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["saved-searches"] });
    },
  });

  if (sessionQuery.isPending) {
    return (
      <SavedSearchesFrame>
        <LoadingState label={t("loading")} />
      </SavedSearchesFrame>
    );
  }

  if (sessionQuery.isError) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <SavedSearchesFrame>
        {needsSignIn ? (
          <Card className="mx-auto max-w-xl rounded-xl shadow-none">
            <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center">
              <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
              <p className="text-sm leading-6 text-muted-foreground">{t("signInRequired")}</p>
              <Link href="/login" className={buttonVariants({ size: "lg" })}>
                {t("signIn")}
              </Link>
            </CardContent>
          </Card>
        ) : (
          <RequestError message={t("requestFailed")} onRetry={() => void sessionQuery.refetch()} />
        )}
      </SavedSearchesFrame>
    );
  }

  const searches = searchesQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const editingSearch = searches.find((search) => search.id === editingId);

  return (
    <SavedSearchesFrame>
      <WorkspacePageHeader title={t("title")} description={t("description")} eyebrow={t("eyebrow")} />

      {editingSearch || isCreating ? (
        <SavedSearchForm
          key={editingSearch?.id ?? "new-search"}
          search={editingSearch}
          initialFilters={filters}
          isPending={saveMutation.isPending}
          onSave={(input) => {
            setFeedback(null);
            saveMutation.mutate({ id: editingSearch?.id ?? null, input });
          }}
          onCancelEdit={() => {
            setEditingId(null);
            setIsCreating(false);
          }}
        />
      ) : (
        <Card className="rounded-xl shadow-none">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <Search className="size-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <p className="font-medium">{t("createPromptTitle")}</p>
                <p className="text-sm leading-5 text-muted-foreground">{t("createPromptDescription")}</p>
              </div>
            </div>
            <Button type="button" className="sm:shrink-0" onClick={() => setIsCreating(true)}>
              <Plus aria-hidden="true" />
              {t("newTitle")}
            </Button>
          </CardContent>
        </Card>
      )}

      {feedback && (
        <Alert>
          <Bell aria-hidden="true" />
          <AlertDescription>{t(feedback)}</AlertDescription>
        </Alert>
      )}
      {saveMutation.isError && <RequestError message={t("requestFailed")} />}
      {deleteMutation.isError && <RequestError message={t("requestFailed")} />}

      {searchesQuery.isPending && <LoadingState label={t("loading")} />}
      {searchesQuery.isError && (
        <RequestError message={t("requestFailed")} onRetry={() => void searchesQuery.refetch()} />
      )}
      {searchesQuery.isSuccess && searches.length === 0 && (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Search aria-hidden="true" />
            </EmptyMedia>
            <EmptyDescription>{t("empty")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {searches.length > 0 && (
        <section aria-labelledby="saved-search-list-title" className="space-y-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />
            <h2 id="saved-search-list-title" className="text-lg font-semibold tracking-tight">
              {t("savedListTitle")}
            </h2>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {searches.map((search) => (
              <SavedSearchCard
                key={search.id}
                search={search}
                isEditing={editingId === search.id}
                isDeleting={deleteMutation.isPending && deleteMutation.variables === search.id}
                onEdit={() => {
                  setFeedback(null);
                  setEditingId(search.id);
                }}
                onDelete={() => deleteMutation.mutate(search.id)}
              />
            ))}
          </div>
        </section>
      )}

      {searchesQuery.hasNextPage && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            disabled={searchesQuery.isFetchingNextPage}
            onClick={() => void searchesQuery.fetchNextPage()}
          >
            {searchesQuery.isFetchingNextPage ? t("loading") : t("loadMore")}
          </Button>
        </div>
      )}
    </SavedSearchesFrame>
  );
}

function SavedSearchCard({
  search,
  isEditing,
  isDeleting,
  onEdit,
  onDelete,
}: {
  search: SavedSearchResponse;
  isEditing: boolean;
  isDeleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("SavedSearches");
  const listingsT = useTranslations("Listings");
  const locale = useLocale();
  const criteria = search.criteria;
  const { options: states } = useGeoStates(criteria.countryCode ?? "IN", Boolean(criteria.stateCode));
  const stateName = criteria.stateCode
    ? (states.find((state) => state.value === criteria.stateCode)?.label ?? criteria.stateCode)
    : "";
  const searchLocation = criteria.cityName
    ? [criteria.cityName, stateName].filter(Boolean).join(", ")
    : criteria.countryCode === "IN" && criteria.stateCode === "PB"
      ? listingsT("allPunjab")
      : stateName
        ? listingsT("allState", { state: stateName })
        : listingsT("allLocations");
  const numberFormat = new Intl.NumberFormat(locale);
  const summary = [
    criteria.purpose ? t(`purposes.${criteria.purpose}`) : null,
    <span key="city" className="inline-flex items-center gap-1">
      <MapPin className="size-3.5" aria-hidden="true" />
      {searchLocation}
    </span>,
    criteria.minPrice !== undefined
      ? t("minPriceSummary", { price: numberFormat.format(Number(criteria.minPrice)) })
      : null,
    criteria.maxPrice !== undefined
      ? t("maxPriceSummary", { price: numberFormat.format(Number(criteria.maxPrice)) })
      : null,
    criteria.bedrooms !== undefined ? t("bedroomsSummary", { count: criteria.bedrooms }) : null,
    criteria.propertyTypeId || criteria.localityId || criteria.minAreaSqm || criteria.maxAreaSqm
      ? t("additionalFilters")
      : null,
  ].filter(Boolean);

  return (
    <Card className="rounded-xl shadow-none">
      <CardHeader className="gap-3 px-5 pb-3 pt-5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="size-4 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">{searchLocation}</span>
          </CardTitle>
          <Badge variant={search.alertFrequency === "OFF" ? "outline" : "secondary"} className="gap-1.5">
            <Bell className="size-3.5" aria-hidden="true" />
            {t(`frequency.${search.alertFrequency}`)}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {t("sortLabel")}: {t(`sort.${criteria.sort}`)}
        </p>
      </CardHeader>
      <CardContent className="space-y-4 px-5 pb-5">
        <ul className="flex flex-wrap gap-2">
          {summary
            .filter((item) => typeof item === "string")
            .map((item, index) => (
              <li key={`${item}-${index}`} className="rounded-md bg-muted px-2.5 py-1.5 text-sm text-muted-foreground">
                {item}
              </li>
            ))}
        </ul>
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          <Button type="button" variant="outline" size="sm" disabled={isEditing} onClick={onEdit}>
            {t("edit")}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  aria-label={t("deleteSearchLabel", { location: searchLocation })}
                  disabled={isDeleting}
                />
              }
            >
              {isDeleting ? t("deleting") : t("delete")}
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("confirmDelete")}</AlertDialogTitle>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("cancelDelete")}</AlertDialogCancel>
                <AlertDialogAction onClick={onDelete}>{t("confirmDeleteAction")}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}

function SavedSearchesFrame({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">{children}</div>
    </main>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-4">
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} className="rounded-xl shadow-none">
          <CardContent className="space-y-3 p-5">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function RequestError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const t = useTranslations("Listings");
  return (
    <Alert variant="destructive">
      <TriangleAlert aria-hidden="true" />
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        {onRetry && (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            {t("retry")}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
