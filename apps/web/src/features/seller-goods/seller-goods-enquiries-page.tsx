"use client";

import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { WorkspacePage } from "@/components/layout/workspace-page";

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
    <WorkspacePage>
      <WorkspacePageHeader title={pageT("inboxTitle")} description={pageT("inboxDescription")} />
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
          {enquiries.data?.pages && (
            <div className="grid gap-3 lg:grid-cols-2">
              {enquiries.data.pages
                .flatMap((page) => page.items)
                .map((item) => (
                  <Card key={item.id} className="min-w-0 shadow-none">
                    <CardContent className="grid content-start gap-3 p-4">
                      <div className="min-w-0 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={item.status === "NEW" ? "secondary" : "outline"}>
                            {t(`status.${item.status}`)}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {t("receivedAt", { date: new Date(item.createdAt).toLocaleString(locale) })}
                          </span>
                        </div>
                        <h2 className="line-clamp-2 wrap-break-word font-semibold">{item.listing.title}</h2>
                        <p className="wrap-break-word text-sm">{item.customerName}</p>
                        {item.message && (
                          <div className="space-y-1">
                            <h3 className="text-sm font-medium">{t("message")}</h3>
                            <p className="whitespace-pre-wrap wrap-break-word text-sm leading-5 text-muted-foreground">
                              {item.message}
                            </p>
                          </div>
                        )}
                      </div>
                      <div className="grid gap-3 border-t border-border pt-3">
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
                        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center sm:gap-3">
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
            </div>
          )}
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
    </WorkspacePage>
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
