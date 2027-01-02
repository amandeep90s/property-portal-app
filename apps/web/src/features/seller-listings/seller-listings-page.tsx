"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  CalendarDays,
  CircleAlert,
  CircleX,
  ClipboardList,
  Clock3,
  ExternalLink,
  FileText,
  House,
  IndianRupee,
  MapPin,
  Pencil,
  Plus,
  Send,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, type ReactNode, useState } from "react";

import { ApiClientError } from "@repo/api-client";
import type { SellerListingGroup, SellerListingLifecycleAction } from "@repo/contracts";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { WorkspacePage } from "@/components/layout/workspace-page";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAccountProfileQuery } from "@/features/account/lib/use-account-profile-query";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";
import { formatListingPrice } from "@/features/listings/lib/format-price";
import { SellerListToolbar } from "@/features/seller-workspace/components/seller-list-toolbar";
import { SellerSectionNav } from "@/features/seller-workspace/components/seller-section-nav";

import { sellerListingsApi } from "./lib/seller-listings-api";

export function SellerListingsPage({ group }: { group: SellerListingGroup }) {
  const t = useTranslations("SellerListings");
  const workspaceT = useTranslations("SellerWorkspace");
  const navT = useTranslations("ProtectedNav");
  const listingsT = useTranslations("Listings");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [appealReasons, setAppealReasons] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<
    | { kind: "submit"; id: string; title: string }
    | { kind: "lifecycle"; id: string; title: string; action: SellerListingLifecycleAction }
    | null
  >(null);
  const [authorityAttested, setAuthorityAttested] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("UPDATED_DESC");
  const sessionQuery = useAuthSessionQuery();
  const profileQuery = useAccountProfileQuery({ enabled: Boolean(sessionQuery.data) });
  const canManageListings = profileQuery.data?.capabilities.some(
    (capability) => capability === "OWNER" || capability === "DEALER",
  );
  const listingsQuery = useInfiniteQuery({
    queryKey: ["seller-listings", group, search, sort],
    queryFn: ({ pageParam }) => sellerListingsApi.listListings(pageParam, group, search, sort),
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
    mutationFn: (id: string) => sellerListingsApi.submitListing(id, { authorityAttested: true }),
    onSuccess: async () => {
      setConfirmTarget(null);
      await refreshListings();
    },
  });
  const lifecycleMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: SellerListingLifecycleAction }) =>
      sellerListingsApi.updateLifecycle(id, action),
    onSuccess: async () => {
      setConfirmTarget(null);
      await refreshListings();
    },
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
      <WorkspacePageHeader
        title={t(`pages.${group}.title`)}
        description={t(`pages.${group}.description`)}
        eyebrow={t("eyebrow")}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/seller/listings/new" className={buttonVariants({ size: "sm" })}>
            <Plus aria-hidden="true" />
            {t("createDraft")}
          </Link>
        </div>
      </WorkspacePageHeader>

      <SellerSectionNav
        label={workspaceT("navigationLabel")}
        activeKey={group}
        items={[
          {
            key: "ONBOARDING",
            href: "/seller/onboarding",
            label: navT("sellerOnboarding"),
            icon: ClipboardList,
          },
          { key: "DRAFTS", href: "/seller/listings/drafts", label: workspaceT("propertyDrafts"), icon: FileText },
          {
            key: "IN_REVIEW",
            href: "/seller/listings/in-review",
            label: workspaceT("propertyReview"),
            icon: Clock3,
          },
          { key: "ACTIVE", href: "/seller/listings", label: workspaceT("properties"), icon: BadgeCheck },
          {
            key: "APPEALS",
            href: "/seller/listings/appeals",
            label: workspaceT("propertyAppeals"),
            icon: CircleAlert,
          },
        ]}
      />

      <SellerListToolbar
        query={search}
        onQueryChange={setSearch}
        sort={sort}
        onSortChange={setSort}
        total={listingsQuery.data?.pages[0]?.total ?? 0}
        sortOptions={[
          { value: "UPDATED_DESC", label: t("sort.updatedNewest") },
          { value: "UPDATED_ASC", label: t("sort.updatedOldest") },
          { value: "TITLE_ASC", label: t("sort.titleAscending") },
          { value: "TITLE_DESC", label: t("sort.titleDescending") },
        ]}
      />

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
        <Empty className="rounded-xl border border-border/80 bg-card">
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
        <div className="grid items-stretch gap-4 xl:grid-cols-2">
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
              setConfirmTarget({
                kind: "lifecycle",
                id: listing.id,
                title: listing.title || t("untitled"),
                action,
              });
            }

            function submitListing() {
              setAuthorityAttested(false);
              setConfirmTarget({ kind: "submit", id: listing.id, title: listing.title || t("untitled") });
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
              <Card key={listing.id} className="h-full rounded-xl border-border/80 bg-card shadow-none">
                <CardContent className="flex h-full flex-col gap-5 p-5 sm:p-6">
                  <div className="flex min-w-0 items-start gap-3">
                    {listing.coverImage ? (
                      <span className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                        <Image src={listing.coverImage.url} alt="" fill unoptimized className="object-cover" />
                      </span>
                    ) : (
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
                        <House className="size-5" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">{listingsT(`purposes.${listing.purpose}`)}</Badge>
                        <Badge
                          variant={
                            listing.status === "PUBLISHED"
                              ? "default"
                              : listing.status === "REJECTED"
                                ? "destructive"
                                : listing.status === "DRAFT" ||
                                    listing.status === "PENDING_REVIEW" ||
                                    listing.status === "UNDER_REVIEW"
                                  ? "secondary"
                                  : "outline"
                          }
                        >
                          {listing.status === "PUBLISHED" ? (
                            <BadgeCheck className="size-3.5" aria-hidden="true" />
                          ) : listing.status === "REJECTED" ? (
                            <CircleX className="size-3.5" aria-hidden="true" />
                          ) : listing.status === "DRAFT" ? (
                            <FileText className="size-3.5" aria-hidden="true" />
                          ) : listing.status === "PENDING_REVIEW" || listing.status === "UNDER_REVIEW" ? (
                            <Clock3 className="size-3.5" aria-hidden="true" />
                          ) : (
                            <CircleAlert className="size-3.5" aria-hidden="true" />
                          )}
                          {t(`status.${listing.status}`)}
                        </Badge>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <CalendarDays className="size-3.5" aria-hidden="true" />
                          {t("updatedAt", {
                            date: new Date(listing.updatedAt).toLocaleDateString(locale),
                          })}
                        </span>
                      </div>
                      <h2 className="line-clamp-2 text-base leading-6 font-semibold tracking-tight">
                        {listing.title || t("untitled")}
                      </h2>
                      <p className="text-xs text-muted-foreground">{t("reference", { reference: listing.slug })}</p>
                      <p className="flex items-start gap-1.5 text-sm leading-5 text-muted-foreground">
                        <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        <span>{[listing.locality, listing.cityName].filter(Boolean).join(", ")}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span className="flex items-center gap-1.5 font-semibold text-foreground">
                          <IndianRupee className="size-3.5 text-muted-foreground" aria-hidden="true" />
                          {formatListingPrice(listing.price, locale, t("priceOnRequest"))}
                        </span>
                        {listing.expiresAt && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <CalendarDays className="size-3.5" aria-hidden="true" />
                            {t("expiresAt", {
                              date: new Date(listing.expiresAt).toLocaleDateString(locale),
                            })}
                          </span>
                        )}
                        {listing.lastConfirmedAvailableAt && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <BadgeCheck className="size-3.5" aria-hidden="true" />
                            {t("availabilityConfirmedAt", {
                              date: new Date(listing.lastConfirmedAvailableAt).toLocaleDateString(locale),
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    {group === "DRAFTS" && listing.status === "DRAFT" && (
                      <>
                        <Link
                          href={`/seller/listings/${encodeURIComponent(listing.id)}`}
                          className={buttonVariants({ variant: "outline" })}
                        >
                          <Pencil aria-hidden="true" />
                          {t("editDraft")}
                        </Link>
                        <Button type="button" disabled={isWorking} onClick={submitListing}>
                          <Send aria-hidden="true" />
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
                          <Trash2 aria-hidden="true" />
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
                            <ExternalLink aria-hidden="true" />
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
                      <form method="post" onSubmit={submitAppeal} className="grid gap-3 border-t border-border pt-4">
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
      <AlertDialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open && !submitMutation.isPending && !lifecycleMutation.isPending) {
            setConfirmTarget(null);
            setAuthorityAttested(false);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirmActionTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmTarget?.kind === "submit"
                ? t("confirmSubmission", { title: confirmTarget.title })
                : confirmTarget?.kind === "lifecycle"
                  ? t("confirmLifecycle", {
                      action: t(`actions.${confirmTarget.action}`),
                      title: confirmTarget.title,
                    })
                  : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {confirmTarget?.kind === "submit" && (
            <div className="flex items-start gap-3 rounded-lg border border-border p-3">
              <Checkbox
                id="listing-authority-attestation"
                checked={authorityAttested}
                onCheckedChange={(checked) => setAuthorityAttested(checked === true)}
                disabled={submitMutation.isPending}
              />
              <label htmlFor="listing-authority-attestation" className="cursor-pointer text-sm leading-6">
                {t("authorityDeclaration")}
              </label>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitMutation.isPending || lifecycleMutation.isPending}>
              {t("cancel")}
            </AlertDialogCancel>
            <Button
              type="button"
              disabled={
                submitMutation.isPending ||
                lifecycleMutation.isPending ||
                (confirmTarget?.kind === "submit" && !authorityAttested)
              }
              onClick={() => {
                if (confirmTarget?.kind === "submit") submitMutation.mutate(confirmTarget.id);
                if (confirmTarget?.kind === "lifecycle") {
                  lifecycleMutation.mutate({ id: confirmTarget.id, action: confirmTarget.action });
                }
              }}
            >
              {submitMutation.isPending || lifecycleMutation.isPending ? t("confirming") : t("confirmAction")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
            size="sm"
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
  return <WorkspacePage>{children}</WorkspacePage>;
}

function AccessState({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  return (
    <Card className="mx-auto w-full max-w-xl rounded-xl border-border/80 bg-card shadow-none">
      <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center sm:px-10">
        <h1 className="font-heading text-3xl font-medium tracking-tight">{title}</h1>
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
