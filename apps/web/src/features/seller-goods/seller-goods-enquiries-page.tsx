"use client";

import Link from "next/link";
import { ApiClientError } from "@repo/api-client";
import type { SellerGoodsEnquiryStatusInput } from "@repo/contracts";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { goodsEnquiriesApi } from "./lib/goods-enquiries-api";
import { useSellerGoodsAccess } from "./lib/use-seller-goods-access";

const responseStatuses = ["CONTACTED", "CLOSED", "SPAM"] as const;
function isResponseStatus(value: string): value is SellerGoodsEnquiryStatusInput["status"] {
  return responseStatuses.some((status) => status === value);
}

export function SellerGoodsEnquiriesPage() {
  const t = useTranslations("SellerEnquiries");
  const goodsT = useTranslations("SellerGoods");
  const pageT = useTranslations("GoodsEnquiry");
  const locale = useLocale();
  const client = useQueryClient();
  const { session, profile, userId, canManage } = useSellerGoodsAccess();
  const enquiries = useInfiniteQuery({
    queryKey: ["seller-goods-enquiries", userId],
    queryFn: ({ pageParam }) => goodsEnquiriesApi.list(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore && last.page < 10000 ? last.page + 1 : undefined),
    enabled: Boolean(userId && canManage),
    gcTime: 0,
    retry: false,
  });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: SellerGoodsEnquiryStatusInput["status"] }) =>
      goodsEnquiriesApi.updateStatus(id, { status }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["seller-goods-enquiries", userId] });
    },
    gcTime: 0,
  });

  function errorMessage(error: unknown) {
    if (error instanceof ApiClientError && error.status === 401) return goodsT("signInRequired");
    if (error instanceof ApiClientError && error.status === 403) return goodsT("permissionFailed");
    if (error instanceof ApiClientError && error.status === 429) return goodsT("rateLimited");
    return t("requestFailed");
  }

  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <header className="space-y-3 border-b border-border pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{pageT("inboxTitle")}</h1>
          <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{pageT("inboxDescription")}</p>
        </header>
        {(session.isPending || (userId && profile.isPending)) && (
          <div role="status" aria-label={t("loading")}>
            <Skeleton className="h-32 w-full" />
          </div>
        )}
        {session.isError && <ErrorState message={errorMessage(session.error)} retry={() => void session.refetch()} />}
        {userId && profile.isError && (
          <ErrorState message={errorMessage(profile.error)} retry={() => void profile.refetch()} />
        )}
        {userId && profile.isSuccess && !canManage && (
          <Card className="shadow-none">
            <CardContent className="space-y-4 p-6">
              <h2 className="font-semibold">{goodsT("capabilityTitle")}</h2>
              <p className="text-sm text-muted-foreground">{goodsT("capabilityDescription")}</p>
              <Link href="/account" className={buttonVariants({ variant: "outline" })}>
                {goodsT("account")}
              </Link>
            </CardContent>
          </Card>
        )}
        {userId && canManage && (
          <section aria-label={pageT("inboxTitle")} className="space-y-4">
            {enquiries.isPending && (
              <div role="status" aria-label={t("loading")}>
                <Skeleton className="h-32 w-full" />
              </div>
            )}
            {enquiries.isError && (
              <ErrorState message={errorMessage(enquiries.error)} retry={() => void enquiries.refetch()} />
            )}
            {update.isError && <ErrorState message={t("updateFailed")} />}
            {enquiries.isSuccess && enquiries.data.pages.every((page) => page.items.length === 0) && (
              <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">{pageT("empty")}</p>
            )}
            {enquiries.data?.pages
              .flatMap((page) => page.items)
              .map((item) => (
                <Card key={item.id} className="min-w-0 shadow-none">
                  <CardContent className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_16rem]">
                    <div className="min-w-0 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={item.status === "NEW" ? "secondary" : "outline"}>
                          {t(`status.${item.status}`)}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {t("receivedAt", { date: new Date(item.createdAt).toLocaleString(locale) })}
                        </span>
                      </div>
                      <h2 className="break-words font-semibold">{item.listing.title}</h2>
                      <p className="break-words text-sm">{item.customerName}</p>
                      {item.message && (
                        <div className="space-y-1">
                          <h3 className="text-sm font-medium">{t("message")}</h3>
                          <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                            {item.message}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="space-y-4 border-t border-border pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                      <div className="grid gap-2 text-sm">
                        <a
                          className="break-all font-medium underline underline-offset-4"
                          href={`tel:${item.customerPhone}`}
                        >
                          {item.customerPhone}
                        </a>
                        {item.customerEmail ? (
                          <a className="break-all underline underline-offset-4" href={`mailto:${item.customerEmail}`}>
                            {item.customerEmail}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">{t("noEmail")}</span>
                        )}
                      </div>
                      <div className="grid gap-2">
                        <label className="text-sm font-medium" htmlFor={`goods-enquiry-status-${item.id}`}>
                          {t("responseStatus")}
                        </label>
                        <Select
                          value={item.status}
                          disabled={update.isPending}
                          onValueChange={(value) => {
                            if (typeof value === "string" && isResponseStatus(value))
                              update.mutate({ id: item.id, status: value });
                          }}
                        >
                          <SelectTrigger id={`goods-enquiry-status-${item.id}`} className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {item.status === "NEW" && (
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
                        {update.isPending && update.variables?.id === item.id && (
                          <p role="status" className="text-xs text-muted-foreground">
                            {t("updating")}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            {enquiries.hasNextPage && (
              <Button
                type="button"
                variant="outline"
                disabled={enquiries.isFetchingNextPage}
                onClick={() => void enquiries.fetchNextPage()}
              >
                {enquiries.isFetchingNextPage ? t("loading") : t("loadMore")}
              </Button>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  const t = useTranslations("SellerEnquiries");
  return (
    <Alert variant="destructive" role="alert">
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        {retry && (
          <Button type="button" variant="outline" onClick={retry}>
            {t("retry")}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
