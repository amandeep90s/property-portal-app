"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CalendarCheck,
  CalendarDays,
  CircleCheck,
  CircleDot,
  Inbox,
  Mail,
  MessageSquareText,
  Phone,
  ShieldAlert,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { ApiClientError } from "@repo/api-client";
import type { SellerEnquiryStatusInput } from "@repo/contracts";
import { WorkspacePage } from "@/components/layout/workspace-page";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccountProfileQuery } from "@/features/account/lib/use-account-profile-query";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";
import { SellerSectionNav } from "@/features/seller-workspace/components/seller-section-nav";

import { sellerEnquiriesApi } from "./lib/seller-enquiries-api";

const responseStatuses = ["CONTACTED", "VIEWING_ARRANGED", "CLOSED", "SPAM"] as const;

function isResponseStatus(value: string): value is SellerEnquiryStatusInput["status"] {
  return responseStatuses.some((status) => status === value);
}

export function SellerEnquiriesPage() {
  const t = useTranslations("SellerEnquiries");
  const workspaceT = useTranslations("SellerWorkspace");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const sessionQuery = useAuthSessionQuery();
  const profileQuery = useAccountProfileQuery({ enabled: Boolean(sessionQuery.data) });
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
    onSettled: async () => {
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
      <WorkspacePageHeader title={t("title")} description={t("description")} eyebrow={t("eyebrow")} />
      <SellerSectionNav
        label={workspaceT("navigationLabel")}
        activeKey="propertyEnquiries"
        items={[
          {
            key: "propertyEnquiries",
            href: "/seller/enquiries",
            label: workspaceT("propertyEnquiries"),
            icon: MessageSquareText,
          },
          {
            key: "viewingRequests",
            href: "/seller/viewing-requests",
            label: workspaceT("viewingRequests"),
            icon: CalendarCheck,
          },
        ]}
      />

      {enquiriesQuery.isPending && <LoadingState label={t("loading")} />}
      {enquiriesQuery.isError && (
        <RequestError message={t("requestFailed")} onRetry={() => void enquiriesQuery.refetch()} />
      )}
      {enquiriesQuery.isSuccess && enquiries.length === 0 && (
        <Empty className="rounded-xl border border-border/80 bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Inbox aria-hidden="true" />
            </EmptyMedia>
            <EmptyDescription>{t("empty")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {enquiries.length > 0 && (
        <div className="grid gap-4 xl:grid-cols-2">
          {enquiries.map((enquiry) => (
            <Card key={enquiry.id} className="h-full rounded-xl border-border/80 bg-card shadow-none">
              <CardContent className="grid content-start gap-5 p-5 sm:p-6">
                <div className="min-w-0 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={enquiry.status === "NEW" ? "secondary" : "outline"} className="gap-1.5">
                      {enquiry.status === "NEW" ? (
                        <CircleDot className="size-3.5" aria-hidden="true" />
                      ) : enquiry.status === "VIEWING_ARRANGED" ? (
                        <CalendarCheck className="size-3.5" aria-hidden="true" />
                      ) : enquiry.status === "SPAM" ? (
                        <ShieldAlert className="size-3.5" aria-hidden="true" />
                      ) : (
                        <CircleCheck className="size-3.5" aria-hidden="true" />
                      )}
                      {t(`status.${enquiry.status}`)}
                    </Badge>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
                      {t("receivedAt", {
                        date: new Date(enquiry.createdAt).toLocaleString(locale),
                      })}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h2 className="flex items-center gap-1.5 text-base font-semibold tracking-tight">
                      <UserRound className="size-4 text-muted-foreground" aria-hidden="true" />
                      {enquiry.customerName}
                    </h2>
                    <Link
                      href={`/listings/${encodeURIComponent(enquiry.listing.slug)}`}
                      className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                      {enquiry.listing.title}
                    </Link>
                  </div>
                  {enquiry.message && (
                    <div className="space-y-1">
                      <h3 className="flex items-center gap-1.5 text-sm font-medium">
                        <MessageSquareText className="size-3.5 text-muted-foreground" aria-hidden="true" />
                        {t("message")}
                      </h3>
                      <p className="text-sm leading-5 text-muted-foreground whitespace-pre-wrap wrap-anywhere">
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
                <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-[minmax(0,1fr)_minmax(14rem,0.8fr)]">
                  <div className="grid gap-2 text-sm">
                    <a
                      className="flex items-center gap-2 font-medium underline underline-offset-4"
                      href={`tel:${enquiry.customerPhone}`}
                    >
                      <Phone className="size-4 text-muted-foreground" aria-hidden="true" />
                      <span>{enquiry.customerPhone}</span>
                    </a>
                    {enquiry.customerEmail ? (
                      <a
                        className="break-all text-muted-foreground underline underline-offset-4"
                        href={`mailto:${enquiry.customerEmail}`}
                      >
                        <span className="flex items-center gap-2">
                          <Mail className="size-4 shrink-0" aria-hidden="true" />
                          {enquiry.customerEmail}
                        </span>
                      </a>
                    ) : (
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="size-4" aria-hidden="true" />
                        {t("noEmail")}
                      </span>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center sm:gap-3">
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
            size="sm"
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
