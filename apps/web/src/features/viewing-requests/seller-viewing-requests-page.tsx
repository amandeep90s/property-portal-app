"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CircleCheck,
  CircleX,
  House,
  MessageSquareText,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { ApiClientError } from "@repo/api-client";
import type { ViewingRequestStatusInput } from "@repo/contracts";
import { WorkspacePage } from "@/components/layout/workspace-page";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccountProfileQuery } from "@/features/account/lib/use-account-profile-query";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";
import { SellerSectionNav } from "@/features/seller-workspace/components/seller-section-nav";

import { ViewingRequestTimeWindows } from "./components/viewing-request-time-windows";
import { viewingRequestsApi } from "./lib/viewing-requests-api";

export function SellerViewingRequestsPage() {
  const t = useTranslations("ViewingRequests");
  const workspaceT = useTranslations("SellerWorkspace");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const sessionQuery = useAuthSessionQuery();
  const profileQuery = useAccountProfileQuery({ enabled: Boolean(sessionQuery.data) });
  const canManageRequests = profileQuery.data?.capabilities.some(
    (capability) => capability === "OWNER" || capability === "DEALER",
  );
  const requestsQuery = useInfiniteQuery({
    queryKey: ["seller-viewing-requests"],
    queryFn: ({ pageParam }) => viewingRequestsApi.getForSeller({ page: pageParam, pageSize: 20 }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    enabled: Boolean(sessionQuery.data && canManageRequests),
    retry: false,
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ViewingRequestStatusInput["status"] }) =>
      viewingRequestsApi.updateForSeller(id, { status }),
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ["seller-viewing-requests"] });
    },
  });
  const requests = requestsQuery.data?.pages.flatMap((page) => page.items) ?? [];

  if (sessionQuery.isPending || (sessionQuery.data && profileQuery.isPending)) {
    return (
      <SellerViewingRequestsFrame>
        <LoadingState label={t("loading")} />
      </SellerViewingRequestsFrame>
    );
  }
  if (!sessionQuery.data) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <SellerViewingRequestsFrame>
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
      </SellerViewingRequestsFrame>
    );
  }
  if (profileQuery.isError) {
    return (
      <SellerViewingRequestsFrame>
        <RequestError message={t("requestFailed")} onRetry={() => void profileQuery.refetch()} />
      </SellerViewingRequestsFrame>
    );
  }
  if (!canManageRequests) {
    return (
      <SellerViewingRequestsFrame>
        <AccessState
          title={t("sellerCapabilityRequiredTitle")}
          description={t("sellerCapabilityRequiredDescription")}
          action={
            <Link href="/account" className={buttonVariants({ size: "lg" })}>
              {t("manageAccount")}
            </Link>
          }
        />
      </SellerViewingRequestsFrame>
    );
  }

  return (
    <SellerViewingRequestsFrame>
      <WorkspacePageHeader title={t("sellerTitle")} description={t("sellerDescription")} eyebrow={t("eyebrow")} />
      <SellerSectionNav
        label={workspaceT("navigationLabel")}
        activeKey="viewingRequests"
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

      {requestsQuery.isPending && <LoadingState label={t("loading")} />}
      {requestsQuery.isError && (
        <RequestError message={t("requestFailed")} onRetry={() => void requestsQuery.refetch()} />
      )}
      {requestsQuery.isSuccess && requests.length === 0 && (
        <Empty className="rounded-xl border border-border/80 bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarClock aria-hidden="true" />
            </EmptyMedia>
            <EmptyDescription>{t("sellerEmpty")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {requests.length > 0 && (
        <div className="grid gap-4 xl:grid-cols-2">
          {requests.map((request) => (
            <Card key={request.id} className="h-full rounded-xl border-border/80 bg-card shadow-none">
              <CardContent className="grid content-start gap-5 p-5 sm:p-6">
                <div className="min-w-0 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      className="gap-1.5"
                      variant={
                        request.status === "REQUESTED"
                          ? "secondary"
                          : request.status === "CONFIRMED"
                            ? "default"
                            : request.status === "DECLINED"
                              ? "destructive"
                              : "outline"
                      }
                    >
                      {request.status === "REQUESTED" ? (
                        <CalendarClock className="size-3.5" aria-hidden="true" />
                      ) : request.status === "CONFIRMED" ? (
                        <CircleCheck className="size-3.5" aria-hidden="true" />
                      ) : request.status === "DECLINED" ? (
                        <CircleX className="size-3.5" aria-hidden="true" />
                      ) : (
                        <CalendarCheck className="size-3.5" aria-hidden="true" />
                      )}
                      {t(`status.${request.status}`)}
                    </Badge>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarDays className="size-3.5" aria-hidden="true" />
                      {t("createdAt", { date: new Date(request.createdAt).toLocaleString(locale) })}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <House className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <Link
                      href={`/listings/${encodeURIComponent(request.listing.slug)}`}
                      className="line-clamp-2 text-base font-semibold tracking-tight underline-offset-4 hover:underline"
                    >
                      {request.listing.title}
                    </Link>
                  </div>
                  <ViewingRequestTimeWindows windows={request.requestedTimeWindows} />
                </div>
                {request.status === "REQUESTED" && (
                  <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                    <Button
                      size="sm"
                      type="button"
                      variant="outline"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate({ id: request.id, status: "DECLINED" })}
                    >
                      <CircleX aria-hidden="true" />
                      {statusMutation.isPending &&
                      statusMutation.variables?.id === request.id &&
                      statusMutation.variables?.status === "DECLINED"
                        ? t("updating")
                        : t("decline")}
                    </Button>
                    <Button
                      size="sm"
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate({ id: request.id, status: "CONFIRMED" })}
                    >
                      <CircleCheck aria-hidden="true" />
                      {statusMutation.isPending &&
                      statusMutation.variables?.id === request.id &&
                      statusMutation.variables?.status === "CONFIRMED"
                        ? t("updating")
                        : t("confirm")}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {statusMutation.isError && <RequestError message={t("updateFailed")} />}
      {requestsQuery.hasNextPage && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={requestsQuery.isFetchingNextPage}
            onClick={() => void requestsQuery.fetchNextPage()}
          >
            {requestsQuery.isFetchingNextPage ? t("loading") : t("loadMore")}
          </Button>
        </div>
      )}
    </SellerViewingRequestsFrame>
  );
}

function SellerViewingRequestsFrame({ children }: { children: ReactNode }) {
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
  const t = useTranslations("ViewingRequests");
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
