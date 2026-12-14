"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiClientError } from "@repo/api-client";
import { privacyRequestCreateSchema, privacyRequestTypeSchema, type PrivacyRequestCreate } from "@repo/contracts";
import { ArrowLeft, ShieldCheck, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/form/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { authApi } from "@/features/auth/lib/auth-api";
import { privacyRequestsApi } from "./lib/privacy-requests-api";

type RequestForm = { requestType: string };

export function PrivacyRequestsPage() {
  const t = useTranslations("PrivacyRequests");
  const sessionQuery = useQuery({
    queryKey: ["auth-session"],
    queryFn: authApi.getSession,
    retry: false,
  });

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
  const locale = useLocale();
  const queryClient = useQueryClient();
  const queryKey = ["privacy-requests", userId];
  const form = useForm<RequestForm>({ defaultValues: { requestType: "" } });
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
      <header className="space-y-3 border-b border-border pb-7">
        <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">{t("eyebrow")}</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
      </header>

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
          <Card className="shadow-none">
            <CardHeader>
              <h2 className="text-lg font-semibold">{t("createTitle")}</h2>
              <CardDescription>{t("createDescription")}</CardDescription>
            </CardHeader>
            <CardContent>
              <form noValidate onSubmit={form.handleSubmit(submit)} className="max-w-xl space-y-5">
                <FormField control={form.control} name="requestType" label={t("typeLabel")} requiredIndicator>
                  {({ field, fieldState, id, describedBy }) => (
                    <NativeSelect
                      id={id}
                      className="w-full"
                      name={field.name}
                      ref={field.ref}
                      value={field.value}
                      onBlur={field.onBlur}
                      onChange={(event) => {
                        field.onChange(event);
                        form.clearErrors("requestType");
                      }}
                      disabled={createMutation.isPending}
                      required
                      aria-invalid={fieldState.invalid}
                      aria-describedby={describedBy}
                    >
                      <NativeSelectOption value="">{t("chooseType")}</NativeSelectOption>
                      {privacyRequestTypeSchema.options.map((type) => (
                        <NativeSelectOption key={type} value={type}>
                          {t(`types.${type}`)}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  )}
                </FormField>
                {createMutation.isError && <ErrorMessage message={t("submitFailed")} />}
                {createMutation.isSuccess && (
                  <Alert role="status">
                    <ShieldCheck aria-hidden="true" />
                    <AlertDescription>{t("submitted")}</AlertDescription>
                  </Alert>
                )}
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? t("submitting") : t("submit")}
                </Button>
              </form>
            </CardContent>
          </Card>

          <section aria-labelledby="privacy-history-title" className="space-y-4">
            <h2 id="privacy-history-title" className="text-xl font-semibold">
              {t("historyTitle")}
            </h2>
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
              <p className="rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">{t("empty")}</p>
            )}
            {requests.length > 0 && (
              <ul className="grid gap-3">
                {requests.map((request) => (
                  <li key={request.id} className="rounded-lg border border-border bg-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-semibold">{t(`types.${request.requestType}`)}</h3>
                      <Badge variant="outline">{t(`statuses.${request.status}`)}</Badge>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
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
        </>
      )}
    </PageFrame>
  );
}

function PageFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("PrivacyRequests");
  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Link href="/account" className={buttonVariants({ variant: "ghost", className: "w-fit px-2" })}>
          <ArrowLeft aria-hidden="true" />
          {t("backToAccount")}
        </Link>
        {children}
      </div>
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
