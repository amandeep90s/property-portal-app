"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CalendarDays, Clock3, Mail, MessageSquareText, Package, Phone, UserRound } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

import { ApiClientError } from "@repo/api-client";
import type { SellerGoodsEnquiryStatusInput } from "@repo/contracts";
import { WorkspacePage } from "@/components/layout/workspace-page";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { SellerSectionNav } from "@/features/seller-workspace/components/seller-section-nav";

import { goodsEnquiriesApi } from "./lib/goods-enquiries-api";
import { useSellerGoodsAccess } from "./lib/use-seller-goods-access";

const responseStatuses = ["CONTACTED", "CLOSED", "SPAM"] as const;
function isResponseStatus(value: string): value is SellerGoodsEnquiryStatusInput["status"] {
  return responseStatuses.some((status) => status === value);
}

export function SellerGoodsEnquiriesPage() {
  const t = useTranslations("SellerEnquiries");
  const workspaceT = useTranslations("SellerWorkspace");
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
      <SellerSectionNav
        label={workspaceT("navigationLabel")}
        activeKey="goodsEnquiries"
        items={[
          { key: "goodsDrafts", href: "/seller/goods", label: workspaceT("goodsDrafts"), icon: Package },
          { key: "goodsReview", href: "/seller/goods/reviews", label: workspaceT("goodsReview"), icon: Clock3 },
          { key: "goodsManage", href: "/seller/goods/listings", label: workspaceT("goodsManage"), icon: BadgeCheck },
          {
            key: "goodsEnquiries",
            href: "/seller/goods-enquiries",
            label: workspaceT("goodsEnquiries"),
            icon: MessageSquareText,
          },
        ]}
      />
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
        <Card className="rounded-xl border-border/80 bg-card shadow-none">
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
            <p className="border-t border-border py-5 text-sm text-muted-foreground">{pageT("empty")}</p>
          )}
          {enquiries.data?.pages && (
            <div className="grid gap-4 xl:grid-cols-2">
              {enquiries.data.pages
                .flatMap((page) => page.items)
                .map((item) => (
                  <Card key={item.id} className="h-full min-w-0 rounded-xl border-border/80 bg-card shadow-none">
                    <CardContent className="grid content-start gap-5 p-5 sm:p-6">
                      <div className="min-w-0 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={item.status === "NEW" ? "secondary" : "outline"} className="gap-1.5">
                            {item.status === "NEW" ? (
                              <Clock3 className="size-3.5" aria-hidden="true" />
                            ) : (
                              <BadgeCheck className="size-3.5" aria-hidden="true" />
                            )}
                            {t(`status.${item.status}`)}
                          </Badge>
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <CalendarDays className="size-3.5" aria-hidden="true" />
                            {t("receivedAt", { date: new Date(item.createdAt).toLocaleString(locale) })}
                          </span>
                        </div>
                        <h2 className="line-clamp-2 wrap-break-word font-semibold">{item.listing.title}</h2>
                        <p className="flex items-center gap-1.5 wrap-break-word text-sm">
                          <UserRound className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                          {item.customerName}
                        </p>
                        {item.message && (
                          <div className="space-y-1">
                            <h3 className="flex items-center gap-1.5 text-sm font-medium">
                              <MessageSquareText className="size-3.5 text-muted-foreground" aria-hidden="true" />
                              {t("message")}
                            </h3>
                            <p className="whitespace-pre-wrap wrap-break-word text-sm leading-5 text-muted-foreground">
                              {item.message}
                            </p>
                          </div>
                        )}
                      </div>
                      <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-[minmax(0,1fr)_minmax(14rem,0.8fr)]">
                        <div className="grid gap-2 text-sm">
                          <a
                            className="flex items-center gap-2 break-all font-medium underline underline-offset-4"
                            href={`tel:${item.customerPhone}`}
                          >
                            <Phone className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            {item.customerPhone}
                          </a>
                          {item.customerEmail ? (
                            <a
                              className="flex items-center gap-2 break-all underline underline-offset-4"
                              href={`mailto:${item.customerEmail}`}
                            >
                              <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                              {item.customerEmail}
                            </a>
                          ) : (
                            <span className="flex items-center gap-2 text-muted-foreground">
                              <Mail className="size-4" aria-hidden="true" />
                              {t("noEmail")}
                            </span>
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
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={enquiries.isFetchingNextPage}
                onClick={() => void enquiries.fetchNextPage()}
              >
                {enquiries.isFetchingNextPage ? t("loading") : t("loadMore")}
              </Button>
            </div>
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
