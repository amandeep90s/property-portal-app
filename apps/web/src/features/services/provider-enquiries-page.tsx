"use client";

import Link from "next/link";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { authApi } from "@/features/auth/lib/auth-api";
import { unwrapApiAction } from "@/lib/api-action-result";
import { listProviderServiceEnquiriesAction } from "./lib/service-actions";

export function ProviderEnquiriesPage() {
  const t = useTranslations("Services");
  const locale = useLocale();
  const session = useQuery({
    queryKey: ["auth-session"],
    queryFn: authApi.getSession,
    retry: false,
  });
  const enquiries = useInfiniteQuery({
    queryKey: ["provider-service-enquiries"],
    queryFn: async ({ pageParam }) =>
      unwrapApiAction(await listProviderServiceEnquiriesAction({ page: pageParam, pageSize: 20 })),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore && lastPage.page < 10000 ? lastPage.page + 1 : undefined),
    enabled: Boolean(session.data),
    retry: false,
  });
  const forbidden = enquiries.error instanceof ApiClientError && enquiries.error.status === 403;
  const unauthorized = enquiries.error instanceof ApiClientError && enquiries.error.status === 401;
  const signedOut = session.error instanceof ApiClientError && session.error.status === 401;
  const items =
    forbidden || unauthorized || signedOut ? [] : (enquiries.data?.pages.flatMap((page) => page.items) ?? []);
  return (
    <main className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="space-y-3 border-b border-border pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("inboxTitle")}</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("inboxDescription")}</p>
      </header>
      {(session.isPending || (session.data && enquiries.isPending)) && <p role="status">{t("loading")}</p>}
      {(signedOut || unauthorized) && (
        <Link href="/login" className={buttonVariants({ className: "w-fit" })}>
          {t("signIn")}
        </Link>
      )}
      {forbidden && (
        <div className="space-y-3">
          <p role="alert">{t("providerRequired")}</p>
          <Link href="/account" className={buttonVariants({ variant: "outline" })}>
            {t("manageAccount")}
          </Link>
        </div>
      )}
      {((session.isError && !signedOut) || (enquiries.isError && !forbidden && !unauthorized)) && (
        <div role="alert" className="space-y-3">
          <p>{t("requestFailed")}</p>
          <Button variant="outline" onClick={() => void (session.isError ? session.refetch() : enquiries.refetch())}>
            {t("retry")}
          </Button>
        </div>
      )}
      {enquiries.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t("inboxEmpty")}</p>}
      {items.map((item) => (
        <Card key={item.id} className="rounded-xl shadow-none">
          <CardContent className="space-y-3 p-5">
            <h2 className="text-lg font-semibold wrap-anywhere">{item.serviceTitle}</h2>
            <p className="text-sm text-muted-foreground">{new Date(item.createdAt).toLocaleString(locale)}</p>
            <p className="text-sm font-medium wrap-anywhere">{item.customerName}</p>
            {item.customerPhone && (
              <p>
                <a className="text-sm underline" href={`tel:${item.customerPhone}`}>
                  {item.customerPhone}
                </a>
              </p>
            )}
            {item.customerEmail && (
              <p>
                <a className="text-sm break-all underline" href={`mailto:${item.customerEmail}`}>
                  {item.customerEmail}
                </a>
              </p>
            )}
            {item.message && <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">{item.message}</p>}
          </CardContent>
        </Card>
      ))}
      {enquiries.hasNextPage && !forbidden && !unauthorized && !signedOut && (
        <Button
          className="w-fit"
          variant="outline"
          disabled={enquiries.isFetchingNextPage}
          onClick={() => void enquiries.fetchNextPage()}
        >
          {enquiries.isFetchingNextPage ? t("loading") : t("loadMore")}
        </Button>
      )}
    </main>
  );
}
