"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, CircleCheck, CircleX, FileText, ShieldCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import { type PrivacyRequestCreate, privacyRequestCreateSchema, privacyRequestTypeSchema } from "@repo/contracts";
import { FormCombobox } from "@/components/form/form-combobox";
import { FormTextarea } from "@/components/form/form-textarea";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";

import { privacyRequestsApi } from "./lib/privacy-requests-api";

type RequestForm = { requestType: string; details: string };

export function PrivacyRequestsPage() {
  const t = useTranslations("PrivacyRequests");
  const sessionQuery = useAuthSessionQuery();

  if (sessionQuery.isPending) {
    return (
      <PageFrame>
        <div role="status" aria-label={t("loading")} className="space-y-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-48 w-full" />
        </div>
      </PageFrame>
    );
  }

  if (!sessionQuery.data) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <PageFrame>
        <Card className="mx-auto w-full max-w-xl shadow-none">
          <CardContent className="flex flex-col items-center gap-4 p-6 text-center sm:p-10">
            <h1 className="text-2xl font-semibold">{t(needsSignIn ? "signInTitle" : "sessionFailedTitle")}</h1>
            <p className="text-sm text-muted-foreground">{t(needsSignIn ? "signInDescription" : "sessionFailed")}</p>
            {needsSignIn ? (
              <Link href="/login" className={buttonVariants()}>
                {t("signIn")}
              </Link>
            ) : (
              <Button type="button" onClick={() => void sessionQuery.refetch()}>
                {t("retry")}
              </Button>
            )}
          </CardContent>
        </Card>
      </PageFrame>
    );
  }

  return <PrivacyRequestsContent key={sessionQuery.data.user.id} userId={sessionQuery.data.user.id} />;
}

function PrivacyRequestsContent({ userId }: { userId: string }) {
  const t = useTranslations("PrivacyRequests");
  const comboT = useTranslations("Combobox");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const queryKey = ["privacy-requests", userId];
  const form = useForm<RequestForm>({ defaultValues: { requestType: "", details: "" } });
  const requestsQuery = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => privacyRequestsApi.getMine({ page: pageParam, pageSize: 20 }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore && lastPage.page < 10_000 ? lastPage.page + 1 : undefined),
    gcTime: 0,
    retry: false,
  });
  const createMutation = useMutation({
    mutationFn: (input: PrivacyRequestCreate) => privacyRequestsApi.create(input),
    onSuccess: () => {
      form.reset();
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });
  const requests = requestsQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const lastPage = requestsQuery.data?.pages.at(-1);
  const sessionExpired =
    (requestsQuery.error instanceof ApiClientError && requestsQuery.error.status === 401) ||
    (createMutation.error instanceof ApiClientError && createMutation.error.status === 401);

  function submit(values: RequestForm) {
    form.clearErrors();
    createMutation.reset();
    const parsed = privacyRequestCreateSchema.safeParse(values);
    if (!parsed.success) {
      form.setError("requestType", { message: t("validationRequired") });
      return;
    }
    createMutation.mutate(parsed.data);
  }

  return (
    <PageFrame>
      <WorkspacePageHeader title={t("title")} description={t("description")} eyebrow={t("eyebrow")} />

      {sessionExpired ? (
        <Alert variant="destructive" role="alert">
          <TriangleAlert aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center gap-3">
            <span>{t("sessionExpired")}</span>
            <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
              {t("signIn")}
            </Link>
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(19rem,0.85fr)_minmax(0,1.15fr)]">
            <Card className="shadow-none">
              <CardHeader className="gap-3 border-b border-border px-5 py-4 sm:px-6">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                    <FileText className="size-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold">{t("createTitle")}</h2>
                    <CardDescription>{t("createDescription")}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-5 py-5 sm:px-6">
                <form method="post" noValidate onSubmit={form.handleSubmit(submit)} className="space-y-5">
                  <FormCombobox
                    control={form.control}
                    name="requestType"
                    label={t("typeLabel")}
                    requiredIndicator
                    options={privacyRequestTypeSchema.options.map((type) => ({
                      value: type,
                      label: t(`types.${type}`),
                    }))}
                    placeholder={t("chooseType")}
                    emptyMessage={comboT("noOptions")}
                    disabled={createMutation.isPending}
                    onValueChange={() => form.clearErrors("requestType")}
                  />
                  <FormTextarea
                    control={form.control}
                    name="details"
                    label={t("detailsLabel")}
                    description={t("detailsHelp")}
                    rows={4}
                    maxLength={2000}
                    disabled={createMutation.isPending}
                  />
                  {createMutation.isError && <ErrorMessage message={t("submitFailed")} />}
                  {createMutation.isSuccess && (
                    <Alert role="status">
                      <ShieldCheck aria-hidden="true" />
                      <AlertDescription>{t("submitted")}</AlertDescription>
                    </Alert>
                  )}
                  <div className="border-t border-border pt-4">
                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending ? t("submitting") : t("submit")}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <section aria-labelledby="privacy-history-title" className="min-w-0 space-y-4">
              <div className="flex items-center gap-2">
                <CalendarClock className="size-4 text-muted-foreground" aria-hidden="true" />
                <h2 id="privacy-history-title" className="text-lg font-semibold tracking-tight">
                  {t("historyTitle")}
                </h2>
              </div>
              {requestsQuery.isPending && (
                <div role="status" aria-label={t("loading")} className="space-y-3">
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              )}
              {requestsQuery.isError && (
                <ErrorMessage
                  message={t("loadFailed")}
                  action={
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void (requestsQuery.isFetchNextPageError
                          ? requestsQuery.fetchNextPage()
                          : requestsQuery.refetch())
                      }
                    >
                      {t("retry")}
                    </Button>
                  }
                />
              )}
              {requestsQuery.isSuccess && requests.length === 0 && (
                <p className="rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">
                  {t("empty")}
                </p>
              )}
              {requests.length > 0 && (
                <ul className="grid items-start gap-3">
                  {requests.map((request) => (
                    <li key={request.id} className="rounded-xl border border-border bg-card p-4 sm:p-5">
                      <div className="flex items-start gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <FileText className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h3 className="font-semibold leading-5">{t(`types.${request.requestType}`)}</h3>
                            <Badge
                              variant={
                                request.status === "REJECTED"
                                  ? "destructive"
                                  : request.status === "COMPLETED"
                                    ? "secondary"
                                    : "outline"
                              }
                              className="gap-1.5"
                            >
                              {request.status === "REJECTED" ? (
                                <CircleX className="size-3.5" aria-hidden="true" />
                              ) : request.status === "COMPLETED" ? (
                                <CircleCheck className="size-3.5" aria-hidden="true" />
                              ) : (
                                <CalendarClock className="size-3.5" aria-hidden="true" />
                              )}
                              {t(`statuses.${request.status}`)}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span>
                              {t("createdAt", {
                                date: new Date(request.createdAt).toLocaleString(locale),
                              })}
                            </span>
                            {request.resolvedAt && (
                              <span>
                                {t("resolvedAt", {
                                  date: new Date(request.resolvedAt).toLocaleString(locale),
                                })}
                              </span>
                            )}
                          </div>
                          {request.details && (
                            <p className="whitespace-pre-wrap border-t border-border pt-3 text-sm leading-6">
                              {request.details}
                            </p>
                          )}
                          {request.statusReason && (
                            <div className="rounded-lg bg-muted/60 px-3 py-2.5 text-sm leading-5">
                              <span className="font-medium">{t("statusReason")}: </span>
                              <span className="whitespace-pre-wrap text-muted-foreground">{request.statusReason}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {requestsQuery.hasNextPage && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={requestsQuery.isFetchingNextPage}
                  onClick={() => void requestsQuery.fetchNextPage()}
                >
                  {requestsQuery.isFetchingNextPage ? t("loading") : t("loadMore")}
                </Button>
              )}
              {lastPage?.hasMore && lastPage.page >= 10_000 && (
                <p className="text-sm text-muted-foreground">{t("pageLimit")}</p>
              )}
            </section>
          </div>
        </>
      )}
    </PageFrame>
  );
}

function PageFrame({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">{children}</div>
    </main>
  );
}

function ErrorMessage({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <Alert variant="destructive" role="alert">
      <TriangleAlert aria-hidden="true" />
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        {action}
      </AlertDescription>
    </Alert>
  );
}
