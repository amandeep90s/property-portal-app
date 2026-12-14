"use client";

import Link from "next/link";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { ApiClientError } from "@repo/api-client";
import { Bookmark, Trash2, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { authApi } from "@/features/auth/lib/auth-api";
import { ListingCard } from "./components/listing-card";
import { savedItemsApi } from "./lib/saved-items-api";

const pageSize = 20;

export function SavedListingsPage() {
  const t = useTranslations("SavedListings");
  const listingsT = useTranslations("Listings");
  const [removeTarget, setRemoveTarget] = useState<{ id: string; title: string } | null>(null);
  const sessionQuery = useQuery({
    queryKey: ["auth-session"],
    queryFn: authApi.getSession,
    retry: false,
  });
  const queryClient = useQueryClient();
  const listingsQuery = useInfiniteQuery({
    queryKey: ["saved-listings"],
    queryFn: ({ pageParam }) => savedItemsApi.getListings({ page: pageParam, pageSize }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    enabled: Boolean(sessionQuery.data),
    retry: false,
  });
  const removeMutation = useMutation({
    mutationFn: (listingId: string) => savedItemsApi.removeListing(listingId),
    onSuccess: async () => {
      setRemoveTarget(null);
      await queryClient.invalidateQueries({ queryKey: ["saved-listings"] });
    },
  });

  if (sessionQuery.isPending) {
    return (
      <SavedListingsFrame>
        <LoadingState label={t("loading")} />
      </SavedListingsFrame>
    );
  }

  if (sessionQuery.isError) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <SavedListingsFrame>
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
      </SavedListingsFrame>
    );
  }

  const items = listingsQuery.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <SavedListingsFrame>
      <header className="flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">{t("eyebrow")}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
        </div>
        <Link href="/" className={buttonVariants({ variant: "outline", className: "w-fit" })}>
          {t("browseLink")}
        </Link>
      </header>

      {listingsQuery.isPending && <LoadingState label={t("loading")} />}
      {listingsQuery.isError && (
        <RequestError message={t("requestFailed")} onRetry={() => void listingsQuery.refetch()} />
      )}
      {listingsQuery.isSuccess && items.length === 0 && (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Bookmark aria-hidden="true" />
            </EmptyMedia>
            <EmptyDescription>{t("empty")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {items.length > 0 && (
        <div className="grid gap-3">
          {items.map(({ listing }) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              headingLevel="h2"
              actions={
                <>
                  <Link
                    href={`/listings/${encodeURIComponent(listing.slug)}`}
                    className={buttonVariants({ size: "sm" })}
                  >
                    {listingsT("viewListing")}
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={t("removeListing", { title: listing.title })}
                    disabled={removeMutation.isPending}
                    onClick={() => {
                      removeMutation.reset();
                      setRemoveTarget({ id: listing.id, title: listing.title });
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                    {removeMutation.isPending && removeMutation.variables === listing.id ? t("removing") : t("remove")}
                  </Button>
                </>
              }
            />
          ))}
        </div>
      )}

      <DeleteConfirmationDialog
        open={removeTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
        onConfirm={() => {
          if (removeTarget) removeMutation.mutate(removeTarget.id);
        }}
        description={t("confirmRemove", { title: removeTarget?.title ?? "" })}
        pending={removeMutation.isPending}
        error={removeMutation.isError ? t("requestFailed") : undefined}
      />
      {listingsQuery.hasNextPage && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            disabled={listingsQuery.isFetchingNextPage}
            onClick={() => void listingsQuery.fetchNextPage()}
          >
            {listingsQuery.isFetchingNextPage ? t("loading") : t("loadMore")}
          </Button>
        </div>
      )}
    </SavedListingsFrame>
  );
}

function SavedListingsFrame({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">{children}</div>
    </main>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-4">
      {Array.from({ length: 4 }, (_, index) => (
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
