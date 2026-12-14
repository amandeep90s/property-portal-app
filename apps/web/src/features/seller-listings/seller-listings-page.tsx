"use client";

import Link from "next/link";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import type { SellerListingGroup, SellerListingLifecycleAction } from "@repo/contracts";
import { FileText, Plus, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { accountApi } from "@/features/account/lib/account-api";
import { authApi } from "@/features/auth/lib/auth-api";
import { formatListingPrice } from "@/features/listings/lib/format-price";
import { sellerListingsApi } from "./lib/seller-listings-api";

export function SellerListingsPage({ group }: { group: SellerListingGroup }) {
  const t = useTranslations("SellerListings");
  const listingsT = useTranslations("Listings");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [appealReasons, setAppealReasons] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const sessionQuery = useQuery({
    queryKey: ["auth-session"],
    queryFn: authApi.getSession,
    retry: false,
  });
  const profileQuery = useQuery({
    queryKey: ["account-profile"],
    queryFn: async () => {
      try {
        return await accountApi.getMyProfile();
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: Boolean(sessionQuery.data),
    retry: false,
  });
  const canManageListings = profileQuery.data?.capabilities.some(
    (capability) => capability === "OWNER" || capability === "DEALER",
  );
  const listingsQuery = useInfiniteQuery({
    queryKey: ["seller-listings", group],
    queryFn: ({ pageParam }) => sellerListingsApi.listListings(pageParam, group),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    enabled: Boolean(sessionQuery.data && canManageListings),
    retry: false,
  });
  const refreshListings = () => queryClient.invalidateQueries({ queryKey: ["seller-listings"] });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sellerListingsApi.deleteDraft(id),
    onSuccess: async () => {
      setDeleteTarget(null);
      await refreshListings();
    },
  });
  const submitMutation = useMutation({
    mutationFn: (id: string) => sellerListingsApi.submitListing(id),
    onSuccess: refreshListings,
  });
  const lifecycleMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: SellerListingLifecycleAction }) =>
      sellerListingsApi.updateLifecycle(id, action),
    onSuccess: refreshListings,
  });
  const appealMutation = useMutation({
    mutationFn: ({ id, candidateId, reason }: { id: string; candidateId: string; reason: string }) =>
      sellerListingsApi.createDuplicateAppeal(id, { candidateId, reason }),
    onSuccess: async () => {
      await refreshListings();
      setAppealReasons({});
    },
  });
  const listings = listingsQuery.data?.pages.flatMap((page) => page.items) ?? [];

  if (sessionQuery.isPending || (sessionQuery.data && profileQuery.isPending)) {
    return (
      <SellerListingsFrame>
        <LoadingState label={t("loading")} />
      </SellerListingsFrame>
    );
  }
  if (!sessionQuery.data) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <SellerListingsFrame>
        <AccessState
          title={t(needsSignIn ? "signInTitle" : "loadFailedTitle")}
          description={t(needsSignIn ? "signInDescription" : "requestFailed")}
          action={
            needsSignIn ? (
              <Link href="/login" className={buttonVariants({ size: "lg" })}>
                {t("signIn")}
              </Link>
            ) : (
              <Button type="button" onClick={() => void sessionQuery.refetch()}>
                {t("retry")}
              </Button>
            )
          }
        />
      </SellerListingsFrame>
    );
  }
  if (profileQuery.isError) {
    return (
      <SellerListingsFrame>
        <RequestError message={t("requestFailed")} onRetry={() => void profileQuery.refetch()} />
      </SellerListingsFrame>
    );
  }
  if (!canManageListings) {
    return (
      <SellerListingsFrame>
        <AccessState
          title={t("sellerCapabilityRequiredTitle")}
          description={t("sellerCapabilityRequiredDescription")}
          action={
            <Link href="/account" className={buttonVariants({ size: "lg" })}>
              {t("manageAccount")}
            </Link>
          }
        />
      </SellerListingsFrame>
    );
  }

  return (
    <SellerListingsFrame>
      <header className="flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <p className="text-xs font-semibold tracking-[0.12em] text-primary uppercase">{t("eyebrow")}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">{t(`pages.${group}.title`)}</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t(`pages.${group}.description`)}</p>
        </div>
        {group === "DRAFTS" && (
          <Link href="/seller/listings/new" className={buttonVariants({ size: "lg", className: "w-fit" })}>
            <Plus aria-hidden="true" />
            {t("createDraft")}
          </Link>
        )}
      </header>

      {group === "DRAFTS" && (
        <Alert>
          <AlertDescription>{t("submissionRequirements")}</AlertDescription>
        </Alert>
      )}

      {listingsQuery.isPending && <LoadingState label={t("loading")} />}
      {listingsQuery.isError && (
        <RequestError message={t("requestFailed")} onRetry={() => void listingsQuery.refetch()} />
      )}
      {listingsQuery.isSuccess && listings.length === 0 && (
        <Empty className="border border-border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileText aria-hidden="true" />
            </EmptyMedia>
            <EmptyDescription>{t(`empty.${group}`)}</EmptyDescription>
          </EmptyHeader>
          {group === "DRAFTS" && (
            <Link href="/seller/listings/new" className={buttonVariants({ variant: "outline" })}>
              <Plus aria-hidden="true" />
              {t("createDraft")}
            </Link>
          )}
        </Empty>
      )}
      {listings.length > 0 && (
        <div className="grid gap-3">
          {listings.map((listing) => {
            const isWorking =
              (lifecycleMutation.isPending && lifecycleMutation.variables?.id === listing.id) ||
              (submitMutation.isPending && submitMutation.variables === listing.id) ||
              (deleteMutation.isPending && deleteMutation.variables === listing.id) ||
              (appealMutation.isPending && appealMutation.variables?.id === listing.id);
            const closeAction: SellerListingLifecycleAction | null =
              listing.purpose === "SALE"
                ? "mark-sold"
                : listing.purpose === "RENT" || listing.purpose === "PG"
                  ? "mark-rented"
                  : listing.purpose === "LEASE"
                    ? "mark-leased"
                    : null;

            function runLifecycle(action: SellerListingLifecycleAction) {
              const actionLabel = t(`actions.${action}`);
              if (window.confirm(t("confirmLifecycle", { action: actionLabel, title: listing.title }))) {
                lifecycleMutation.mutate({ id: listing.id, action });
              }
            }

            function submitListing() {
              if (window.confirm(t("confirmSubmission", { title: listing.title }))) {
                submitMutation.mutate(listing.id);
              }
            }

            function submitAppeal(event: FormEvent<HTMLFormElement>) {
              event.preventDefault();
              const reason = appealReasons[listing.id]?.trim() ?? "";
              if (!listing.duplicateCandidateId || reason.length === 0 || reason.length > 500) return;
              appealMutation.mutate({
                id: listing.id,
                candidateId: listing.duplicateCandidateId,
                reason,
              });
            }

            return (
              <Card key={listing.id} className="rounded-lg border-border/80 bg-card shadow-none">
                <CardContent className="grid gap-4 p-5 sm:p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">{listingsT(`purposes.${listing.purpose}`)}</Badge>
                        <Badge variant={listing.status === "PUBLISHED" ? "default" : "outline"}>
                          {t(`status.${listing.status}`)}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {t("updatedAt", {
                            date: new Date(listing.updatedAt).toLocaleDateString(locale),
                          })}
                        </span>
                      </div>
                      <h2 className="text-lg font-semibold tracking-tight">{listing.title || t("untitled")}</h2>
                      <p className="text-sm text-muted-foreground">
                        {[listing.locality, listing.cityName].filter(Boolean).join(", ")}
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span>{formatListingPrice(listing.price, locale, t("priceOnRequest"))}</span>
                        {listing.expiresAt && (
                          <span>
                            {t("expiresAt", {
                              date: new Date(listing.expiresAt).toLocaleDateString(locale),
                            })}
                          </span>
                        )}
                        {listing.lastConfirmedAvailableAt && (
                          <span>
                            {t("availabilityConfirmedAt", {
                              date: new Date(listing.lastConfirmedAvailableAt).toLocaleDateString(locale),
                            })}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      {group === "DRAFTS" && listing.status === "DRAFT" && (
                        <>
                          <Link
                            href={`/seller/listings/${encodeURIComponent(listing.id)}`}
                            className={buttonVariants({ variant: "outline" })}
                          >
                            {t("editDraft")}
                          </Link>
                          <Button type="button" disabled={isWorking} onClick={submitListing}>
                            {submitMutation.isPending && submitMutation.variables === listing.id
                              ? t("submitting")
                              : t("submitForReview")}
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            disabled={isWorking}
                            onClick={() => {
                              deleteMutation.reset();
                              setDeleteTarget({ id: listing.id, title: listing.title || t("untitled") });
                            }}
                          >
                            {deleteMutation.isPending && deleteMutation.variables === listing.id
                              ? t("deleting")
                              : t("deleteDraft")}
                          </Button>
                        </>
                      )}
                      {group === "ACTIVE" && (listing.status === "PUBLISHED" || listing.status === "PAUSED") && (
                        <>
                          {listing.status === "PUBLISHED" && (
                            <Button
                              type="button"
                              variant="outline"
                              disabled={isWorking}
                              onClick={() => runLifecycle("pause")}
                            >
                              {t("actions.pause")}
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="outline"
                            disabled={isWorking}
                            onClick={() => runLifecycle("confirm-availability")}
                          >
                            {t("actions.confirm-availability")}
                          </Button>
                          {closeAction && (
                            <Button
                              type="button"
                              variant="destructive"
                              disabled={isWorking}
                              onClick={() => runLifecycle(closeAction)}
                            >
                              {t(`actions.${closeAction}`)}
                            </Button>
                          )}
                          {listing.status === "PUBLISHED" && (
                            <Link
                              href={`/listings/${encodeURIComponent(listing.slug)}`}
                              className={buttonVariants({ variant: "link" })}
                            >
                              {t("viewPublicListing")}
                            </Link>
                          )}
                        </>
                      )}
                      {group === "ACTIVE" && listing.status === "EXPIRED" && (
                        <Button type="button" disabled={isWorking} onClick={() => runLifecycle("renew")}>
                          {t("actions.renew")}
                        </Button>
                      )}
                    </div>
                  </div>

                  {group === "APPEALS" && listing.status === "REJECTED" && (
                    <Alert variant="destructive">
                      <TriangleAlert aria-hidden="true" />
                      <AlertDescription className="space-y-2">
                        <p>{t("rejectedDescription")}</p>
                        <p>{listing.moderationReason || t("rejectionReasonUnavailable")}</p>
                      </AlertDescription>
                    </Alert>
                  )}
                  {group === "APPEALS" &&
                    listing.status === "REJECTED" &&
                    listing.duplicateCandidateId &&
                    listing.duplicateAppealStatus === null && (
                      <form onSubmit={submitAppeal} className="grid gap-3 border-t border-border pt-4">
                        <label htmlFor={`appeal-${listing.id}`} className="text-sm font-medium">
                          {t("appealReason")}
                        </label>
                        <Textarea
                          id={`appeal-${listing.id}`}
                          required
                          maxLength={500}
                          rows={3}
                          value={appealReasons[listing.id] ?? ""}
                          onChange={(event) =>
                            setAppealReasons((current) => ({
                              ...current,
                              [listing.id]: event.target.value,
                            }))
                          }
                        />
                        <p className="text-xs text-muted-foreground">{t("appealReasonHint")}</p>
                        <Button type="submit" className="w-fit" disabled={isWorking}>
                          {appealMutation.isPending && appealMutation.variables?.id === listing.id
                            ? t("submittingAppeal")
                            : t("submitAppeal")}
                        </Button>
                      </form>
                    )}
                  {group === "APPEALS" && listing.duplicateAppealStatus && (
                    <p className="text-sm text-muted-foreground">
                      {t(`appealStatus.${listing.duplicateAppealStatus}`)}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      <DeleteConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
        description={t("confirmDelete", { title: deleteTarget?.title ?? "" })}
        pending={deleteMutation.isPending}
        error={deleteMutation.isError ? t("requestFailed") : undefined}
      />
      {submitMutation.isError && (
        <RequestError
          message={t(
            submitMutation.error instanceof ApiClientError && submitMutation.error.status === 409
              ? "submissionConflict"
              : "submissionFailed",
          )}
        />
      )}
      {lifecycleMutation.isError && <RequestError message={t("lifecycleFailed")} />}
      {appealMutation.isError && <RequestError message={t("appealFailed")} />}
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
    </SellerListingsFrame>
  );
}

function SellerListingsFrame({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">{children}</div>
    </main>
  );
}

function AccessState({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  return (
    <Card className="mx-auto w-full max-w-xl border-border shadow-none">
      <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center sm:px-10">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm leading-6 text-muted-foreground">{description}</p>
        {action}
      </CardContent>
    </Card>
  );
}

function RequestError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const t = useTranslations("SellerListings");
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
