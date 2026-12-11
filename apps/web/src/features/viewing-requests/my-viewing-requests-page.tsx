"use client";

import Link from "next/link";
import { useInfiniteQuery, useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { ApiClientError } from "@repo/api-client";
import type { ViewingRequestCustomerStatusInput } from "@repo/contracts";
import { CalendarClock, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { authApi } from "@/features/auth/lib/auth-api";
import { ViewingRequestTimeWindows } from "./components/viewing-request-time-windows";
import { viewingRequestsApi } from "./lib/viewing-requests-api";

export function MyViewingRequestsPage() {
  const t = useTranslations("ViewingRequests");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const sessionQuery = useQuery({
    queryKey: ["auth-session"],
    queryFn: authApi.getSession,
    retry: false,
  });
  const requestsQuery = useInfiniteQuery({
    queryKey: ["my-viewing-requests"],
    queryFn: ({ pageParam }) => viewingRequestsApi.getMine({ page: pageParam, pageSize: 20 }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    enabled: Boolean(sessionQuery.data),
    retry: false,
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ViewingRequestCustomerStatusInput["status"] }) =>
      viewingRequestsApi.updateForCustomer(id, { status }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["my-viewing-requests"] });
    },
  });
  const requests = requestsQuery.data?.pages.flatMap((page) => page.items) ?? [];

  if (sessionQuery.isPending) return <ViewingRequestsLoading label={t("loading")} />;
  if (!sessionQuery.data) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <ViewingRequestsFrame>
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
      </ViewingRequestsFrame>
    );
  }

  return (
    <ViewingRequestsFrame>
      <header className="flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">{t("eyebrow")}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("myTitle")}</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("myDescription")}</p>
        </div>
        <Link href="/" className={buttonVariants({ variant: "outline", className: "w-fit" })}>
          {t("browseListings")}
        </Link>
      </header>

      {requestsQuery.isPending && <ViewingRequestsLoading label={t("loading")} />}
      {requestsQuery.isError && (
        <RequestError message={t("requestFailed")} onRetry={() => void requestsQuery.refetch()} />
      )}
      {requestsQuery.isSuccess && requests.length === 0 && (
        <Empty className="border border-border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarClock aria-hidden="true" />
            </EmptyMedia>
            <EmptyDescription>{t("myEmpty")}</EmptyDescription>
          </EmptyHeader>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            {t("browseListings")}
          </Link>
        </Empty>
      )}
      {requests.length > 0 && (
        <div className="grid gap-3">
          {requests.map((request) => (
            <Card key={request.id} className="rounded-xl border-border bg-card shadow-none">
              <CardContent className="grid gap-5 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={request.status === "REQUESTED" ? "secondary" : "outline"}>
                      {t(`status.${request.status}`)}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {t("createdAt", { date: new Date(request.createdAt).toLocaleString(locale) })}
                    </span>
                  </div>
                  <Link
                    href={`/listings/${encodeURIComponent(request.listing.slug)}`}
                    className="text-lg font-semibold tracking-tight underline-offset-4 hover:underline"
                  >
                    {request.listing.title}
                  </Link>
                  <ViewingRequestTimeWindows windows={request.requestedTimeWindows} />
                </div>
                {request.status === "REQUESTED" || request.status === "CONFIRMED" ? (
                  <div className="flex flex-wrap items-start gap-2 md:flex-col">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate({ id: request.id, status: "CANCELLED" })}
                    >
                      {statusMutation.isPending &&
                      statusMutation.variables?.id === request.id &&
                      statusMutation.variables?.status === "CANCELLED"
                        ? t("updating")
                        : t("cancelRequest")}
                    </Button>
                    {request.status === "CONFIRMED" && (
                      <Button
                        type="button"
                        disabled={statusMutation.isPending}
                        onClick={() => statusMutation.mutate({ id: request.id, status: "COMPLETED" })}
                      >
                        {statusMutation.isPending &&
                        statusMutation.variables?.id === request.id &&
                        statusMutation.variables?.status === "COMPLETED"
                          ? t("updating")
                          : t("markCompleted")}
                      </Button>
                    )}
                  </div>
                ) : null}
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
            disabled={requestsQuery.isFetchingNextPage}
            onClick={() => void requestsQuery.fetchNextPage()}
          >
            {requestsQuery.isFetchingNextPage ? t("loading") : t("loadMore")}
          </Button>
        </div>
      )}
    </ViewingRequestsFrame>
  );
}

function ViewingRequestsFrame({ children }: { children: ReactNode }) {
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

function ViewingRequestsLoading({ label }: { label: string }) {
  return (
    <ViewingRequestsFrame>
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
    </ViewingRequestsFrame>
  );
}
