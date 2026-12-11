"use client";

import Link from "next/link";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import type { SellerEnquiryStatusInput } from "@repo/contracts";
import { ArrowLeft, Inbox, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { accountApi } from "@/features/account/lib/account-api";
import { authApi } from "@/features/auth/lib/auth-api";
import { sellerEnquiriesApi } from "./lib/seller-enquiries-api";

const responseStatuses = ["CONTACTED", "VIEWING_ARRANGED", "CLOSED", "SPAM"] as const;

function isResponseStatus(value: string): value is SellerEnquiryStatusInput["status"] {
  return responseStatuses.some((status) => status === value);
}

export function SellerEnquiriesPage() {
  const t = useTranslations("SellerEnquiries");
  const locale = useLocale();
  const queryClient = useQueryClient();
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
  const canManageEnquiries = profileQuery.data?.capabilities.some(
    (capability) => capability === "OWNER" || capability === "DEALER",
  );
  const enquiriesQuery = useInfiniteQuery({
    queryKey: ["seller-enquiries"],
    queryFn: ({ pageParam }) => sellerEnquiriesApi.list(pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    enabled: Boolean(sessionQuery.data && canManageEnquiries),
    retry: false,
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: SellerEnquiryStatusInput["status"] }) =>
      sellerEnquiriesApi.updateStatus(id, { status }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["seller-enquiries"] });
    },
  });
  const enquiries = enquiriesQuery.data?.pages.flatMap((page) => page.items) ?? [];

  if (sessionQuery.isPending || (sessionQuery.data && profileQuery.isPending)) {
    return (
      <SellerEnquiriesFrame>
        <LoadingState label={t("loading")} />
      </SellerEnquiriesFrame>
    );
  }
  if (!sessionQuery.data) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <SellerEnquiriesFrame>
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
      </SellerEnquiriesFrame>
    );
  }
  if (profileQuery.isError) {
    return (
      <SellerEnquiriesFrame>
        <RequestError message={t("requestFailed")} onRetry={() => void profileQuery.refetch()} />
      </SellerEnquiriesFrame>
    );
  }
  if (!canManageEnquiries) {
    return (
      <SellerEnquiriesFrame>
        <AccessState
          title={t("sellerCapabilityRequiredTitle")}
          description={t("sellerCapabilityRequiredDescription")}
          action={
            <Link href="/account" className={buttonVariants({ size: "lg" })}>
              {t("manageAccount")}
            </Link>
          }
        />
      </SellerEnquiriesFrame>
    );
  }

  return (
    <SellerEnquiriesFrame>
      <header className="flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">{t("eyebrow")}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
        </div>
        <Link href="/seller/viewing-requests" className={buttonVariants({ variant: "outline", className: "w-fit" })}>
          {t("viewingRequests")}
        </Link>
      </header>

      {enquiriesQuery.isPending && <LoadingState label={t("loading")} />}
      {enquiriesQuery.isError && (
        <RequestError message={t("requestFailed")} onRetry={() => void enquiriesQuery.refetch()} />
      )}
      {enquiriesQuery.isSuccess && enquiries.length === 0 && (
        <Empty className="border border-border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Inbox aria-hidden="true" />
            </EmptyMedia>
            <EmptyDescription>{t("empty")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {enquiries.length > 0 && (
        <div className="grid gap-3">
          {enquiries.map((enquiry) => (
            <Card key={enquiry.id} className="rounded-xl border-border bg-card shadow-none">
              <CardContent className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
                <div className="min-w-0 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={enquiry.status === "NEW" ? "secondary" : "outline"}>
                      {t(`status.${enquiry.status}`)}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {t("receivedAt", {
                        date: new Date(enquiry.createdAt).toLocaleString(locale),
                      })}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold tracking-tight">{enquiry.customerName}</h2>
                    <Link
                      href={`/listings/${encodeURIComponent(enquiry.listing.slug)}`}
                      className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                      {enquiry.listing.title}
                    </Link>
                  </div>
                  {enquiry.message && (
                    <div className="space-y-1">
                      <h3 className="text-sm font-medium">{t("message")}</h3>
                      <p className="text-sm leading-6 text-muted-foreground whitespace-pre-wrap wrap-anywhere">
                        {enquiry.message}
                      </p>
                    </div>
                  )}
                  {enquiry.contactRevealedAt && (
                    <p className="text-xs text-muted-foreground">
                      {t("contactRevealedAt", {
                        date: new Date(enquiry.contactRevealedAt).toLocaleString(locale),
                      })}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-4 border-t border-border pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                  <div className="grid gap-2 text-sm">
                    <a className="font-medium underline underline-offset-4" href={`tel:${enquiry.customerPhone}`}>
                      {enquiry.customerPhone}
                    </a>
                    {enquiry.customerEmail ? (
                      <a
                        className="break-all text-muted-foreground underline underline-offset-4"
                        href={`mailto:${enquiry.customerEmail}`}
                      >
                        {enquiry.customerEmail}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">{t("noEmail")}</span>
                    )}
                  </div>
                  <div className="grid gap-2">
                    <label className="text-sm font-medium" htmlFor={`enquiry-status-${enquiry.id}`}>
                      {t("responseStatus")}
                    </label>
                    <Select
                      value={enquiry.status}
                      disabled={statusMutation.isPending}
                      onValueChange={(value) => {
                        if (typeof value === "string" && isResponseStatus(value)) {
                          statusMutation.mutate({ id: enquiry.id, status: value });
                        }
                      }}
                    >
                      <SelectTrigger id={`enquiry-status-${enquiry.id}`} className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {enquiry.status === "NEW" && (
                          <SelectItem value="NEW" disabled>
                            {t("status.NEW")}
                          </SelectItem>
                        )}
                        {responseStatuses.map((status) => (
                          <SelectItem key={status} value={status}>
                            {t(`status.${status}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {statusMutation.isPending && statusMutation.variables?.id === enquiry.id && (
                      <p role="status" className="text-xs text-muted-foreground">
                        {t("updating")}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {statusMutation.isError && <RequestError message={t("updateFailed")} />}
      {enquiriesQuery.hasNextPage && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            disabled={enquiriesQuery.isFetchingNextPage}
            onClick={() => void enquiriesQuery.fetchNextPage()}
          >
            {enquiriesQuery.isFetchingNextPage ? t("loading") : t("loadMore")}
          </Button>
        </div>
      )}
    </SellerEnquiriesFrame>
  );
}

function SellerEnquiriesFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("SellerEnquiries");
  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Link href="/seller/listings" className={buttonVariants({ variant: "ghost", className: "w-fit px-2" })}>
          <ArrowLeft aria-hidden="true" />
          {t("backToSellerWorkspace")}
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
  const t = useTranslations("SellerEnquiries");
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
