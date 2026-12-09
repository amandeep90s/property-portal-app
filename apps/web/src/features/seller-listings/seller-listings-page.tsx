"use client";

import Link from "next/link";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import { ArrowLeft, FileText, Plus, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { accountApi } from "@/features/account/lib/account-api";
import { authApi } from "@/features/auth/lib/auth-api";
import { formatListingPrice } from "@/features/listings/lib/format-price";
import { sellerListingsApi } from "./lib/seller-listings-api";

export function SellerListingsPage() {
  const t = useTranslations("SellerListings");
  const listingsT = useTranslations("Listings");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const sessionQuery = useQuery({ queryKey: ["auth-session"], queryFn: authApi.getSession, retry: false });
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
  const draftsQuery = useInfiniteQuery({
    queryKey: ["seller-listing-drafts"],
    queryFn: ({ pageParam }) => sellerListingsApi.listDrafts(pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    enabled: Boolean(sessionQuery.data && canManageListings),
    retry: false,
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => sellerListingsApi.deleteDraft(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["seller-listing-drafts"] });
    },
  });
  const drafts = draftsQuery.data?.pages.flatMap((page) => page.items) ?? [];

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
          <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">{t("eyebrow")}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/seller/enquiries" className={buttonVariants({ variant: "outline", className: "w-fit" })}>
            {t("sellerEnquiries")}
          </Link>
          <Link href="/seller/viewing-requests" className={buttonVariants({ variant: "outline", className: "w-fit" })}>
            {t("sellerViewingRequests")}
          </Link>
          <Link href="/seller/listings/new" className={buttonVariants({ size: "lg", className: "w-fit" })}>
            <Plus aria-hidden="true" />
            {t("createDraft")}
          </Link>
        </div>
      </header>

      {draftsQuery.isPending && <LoadingState label={t("loading")} />}
      {draftsQuery.isError && <RequestError message={t("requestFailed")} onRetry={() => void draftsQuery.refetch()} />}
      {draftsQuery.isSuccess && drafts.length === 0 && (
        <Empty className="border border-border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileText aria-hidden="true" />
            </EmptyMedia>
            <EmptyDescription>{t("empty")}</EmptyDescription>
          </EmptyHeader>
          <Link href="/seller/listings/new" className={buttonVariants({ variant: "outline" })}>
            <Plus aria-hidden="true" />
            {t("createDraft")}
          </Link>
        </Empty>
      )}
      {drafts.length > 0 && (
        <div className="grid gap-3">
          {drafts.map((draft) => (
            <Card key={draft.id} className="rounded-xl border-border bg-card shadow-none">
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:px-6">
                <Link
                  href={`/seller/listings/${encodeURIComponent(draft.id)}`}
                  className="min-w-0 flex-1 space-y-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{listingsT(`purposes.${draft.purpose}`)}</Badge>
                    <Badge variant="outline">{t("draftStatus")}</Badge>
                    <span className="text-sm text-muted-foreground">
                      {new Date(draft.updatedAt).toLocaleDateString(locale)}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold tracking-tight">{draft.title || t("untitled")}</h2>
                  <p className="text-sm text-muted-foreground">
                    {[draft.cityName, draft.countryName].filter(Boolean).join(", ")}
                  </p>
                </Link>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <p className="mr-auto text-base font-semibold sm:mr-2">
                    {formatListingPrice(draft.price, locale, t("priceOnRequest"))}
                  </p>
                  <Link
                    href={`/seller/listings/${encodeURIComponent(draft.id)}`}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    {t("editDraft")}
                  </Link>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={deleteMutation.isPending}
                    onClick={() => {
                      if (window.confirm(t("confirmDelete", { title: draft.title || t("untitled") }))) {
                        deleteMutation.mutate(draft.id);
                      }
                    }}
                  >
                    {deleteMutation.isPending && deleteMutation.variables === draft.id
                      ? t("deleting")
                      : t("deleteDraft")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {deleteMutation.isError && <RequestError message={t("requestFailed")} />}
      {draftsQuery.hasNextPage && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            disabled={draftsQuery.isFetchingNextPage}
            onClick={() => void draftsQuery.fetchNextPage()}
          >
            {draftsQuery.isFetchingNextPage ? t("loading") : t("loadMore")}
          </Button>
        </div>
      )}
    </SellerListingsFrame>
  );
}

function SellerListingsFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("SellerListings");
  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="mx-auto flex max-w-7xl flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Link href="/seller/onboarding" className={buttonVariants({ variant: "ghost", className: "w-fit px-2" })}>
          <ArrowLeft aria-hidden="true" />
          {t("backToSellerSetup")}
        </Link>
        {children}
      </div>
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
