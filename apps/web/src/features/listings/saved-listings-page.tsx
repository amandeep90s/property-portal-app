"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Trash2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

import { ApiClientError } from "@repo/api-client";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";

import { ListingCard } from "./components/listing-card";
import { savedItemsApi } from "./lib/saved-items-api";

const pageSize = 20;

export function SavedListingsPage() {
  const t = useTranslations("SavedListings");
  const [removeTarget, setRemoveTarget] = useState<{ id: string; title: string } | null>(null);
  const sessionQuery = useAuthSessionQuery();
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
      <WorkspacePageHeader title={t("title")} description={t("description")} eyebrow={t("eyebrow")} />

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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map(({ listing }) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              headingLevel="h2"
              imageAction={
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-lg"
                        className="rounded-full border-border bg-background/95 text-primary shadow-sm backdrop-blur-sm hover:border-primary hover:bg-primary hover:text-primary-foreground"
                        aria-label={t("removeListing", { title: listing.title })}
                        disabled={removeMutation.isPending}
                        onClick={() => {
                          removeMutation.reset();
                          setRemoveTarget({ id: listing.id, title: listing.title });
                        }}
                      />
                    }
                  >
                    <Trash2 aria-hidden="true" />
                  </TooltipTrigger>
                  <TooltipContent>{t("removeListing", { title: listing.title })}</TooltipContent>
                </Tooltip>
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
