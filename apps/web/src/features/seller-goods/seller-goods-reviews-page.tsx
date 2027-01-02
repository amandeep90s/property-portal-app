"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Boxes, CalendarDays, CircleX, Clock3, MapPin, MessageSquareText, Package, Pencil, Tag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { ApiClientError } from "@repo/api-client";
import { WorkspacePage } from "@/components/layout/workspace-page";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SellerListToolbar } from "@/features/seller-workspace/components/seller-list-toolbar";
import { SellerSectionNav } from "@/features/seller-workspace/components/seller-section-nav";
import { formatInrAmount } from "@/lib/format-inr";

import { goodsApi } from "./lib/goods-api";
import { useSellerGoodsAccess } from "./lib/use-seller-goods-access";

export function SellerGoodsReviewsPage() {
  const t = useTranslations("SellerGoodsReviews");
  const workspaceT = useTranslations("SellerWorkspace");
  const goodsT = useTranslations("SellerGoods");
  const locale = useLocale();
  const router = useRouter();
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("UPDATED_DESC");
  const { session, profile, userId, canManage } = useSellerGoodsAccess();
  const reviews = useInfiniteQuery({
    queryKey: ["seller-goods-reviews", userId, search, sort],
    queryFn: ({ pageParam }) => goodsApi.listReviews(pageParam, search, sort),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore && last.page < 10000 ? last.page + 1 : undefined),
    enabled: Boolean(userId && canManage),
    retry: false,
  });
  const returnToDraft = useMutation({
    mutationFn: goodsApi.returnToDraft,
    onSuccess: async (draft) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["seller-goods-reviews", userId] }),
        client.invalidateQueries({ queryKey: ["seller-goods-drafts", userId] }),
        client.invalidateQueries({ queryKey: ["seller-goods-draft", userId, draft.id] }),
      ]);
      router.push(`/seller/goods/${encodeURIComponent(draft.id)}`);
    },
  });
  const reviewItems = reviews.data?.pages.flatMap((page) => page.items) ?? [];

  function message(error: unknown, fallback: string) {
    if (error instanceof ApiClientError) {
      if (error.status === 401) return goodsT("signInRequired");
      if (error.status === 403) return goodsT("permissionFailed");
      if (error.status === 429) return goodsT("rateLimited");
    }
    return fallback;
  }

  return (
    <WorkspacePage>
      <WorkspacePageHeader title={t("title")} description={t("description")} />
      <SellerSectionNav
        label={workspaceT("navigationLabel")}
        activeKey="goodsReview"
        items={[
          { key: "goodsDrafts", href: "/seller/goods", label: workspaceT("goodsDrafts"), icon: Package },
          {
            key: "goodsReview",
            href: "/seller/goods/reviews",
            label: workspaceT("goodsReview"),
            icon: Clock3,
          },
          { key: "goodsManage", href: "/seller/goods/listings", label: workspaceT("goodsManage"), icon: Boxes },
          {
            key: "goodsEnquiries",
            href: "/seller/goods-enquiries",
            label: workspaceT("goodsEnquiries"),
            icon: MessageSquareText,
          },
        ]}
      />
      <SellerListToolbar
        query={search}
        onQueryChange={setSearch}
        sort={sort}
        onSortChange={setSort}
        total={reviews.data?.pages[0]?.total ?? 0}
        sortOptions={[
          { value: "UPDATED_DESC", label: goodsT("sort.updatedNewest") },
          { value: "UPDATED_ASC", label: goodsT("sort.updatedOldest") },
          { value: "TITLE_ASC", label: goodsT("sort.titleAscending") },
          { value: "TITLE_DESC", label: goodsT("sort.titleDescending") },
        ]}
      />
      {(session.isPending || (userId && profile.isPending)) && (
        <div role="status" aria-label={t("loading")} className="space-y-3">
          <Skeleton className="h-10 w-1/3" />
          <Skeleton className="h-32 w-full" />
        </div>
      )}
      {session.isError && (
        <ErrorState message={message(session.error, t("loadFailed"))} retry={() => void session.refetch()} />
      )}
      {userId && profile.isError && (
        <ErrorState message={message(profile.error, t("loadFailed"))} retry={() => void profile.refetch()} />
      )}
      {userId && profile.isSuccess && !canManage && (
        <Card className="rounded-xl border-border/80 bg-card shadow-none">
          <CardContent className="space-y-4 p-6">
            <h2 className="text-lg font-semibold">{goodsT("capabilityTitle")}</h2>
            <p className="text-sm text-muted-foreground">{goodsT("capabilityDescription")}</p>
            <Link href="/account" className={buttonVariants({ variant: "outline" })}>
              {goodsT("account")}
            </Link>
          </CardContent>
        </Card>
      )}
      {userId && canManage && (
        <section aria-label={t("title")} className="space-y-4">
          {reviews.isPending && (
            <div role="status" aria-label={t("loading")}>
              <Skeleton className="h-32 w-full" />
            </div>
          )}
          {reviews.isError && (
            <ErrorState message={message(reviews.error, t("loadFailed"))} retry={() => void reviews.refetch()} />
          )}
          {returnToDraft.isError && <ErrorState message={message(returnToDraft.error, t("returnFailed"))} />}
          {reviews.isSuccess && reviews.data.pages.every((page) => page.items.length === 0) && (
            <Card className="rounded-xl border-dashed border-border/80 bg-card shadow-none">
              <CardContent className="space-y-4 p-6 sm:p-8">
                <p className="text-sm text-muted-foreground">{t("empty")}</p>
                <Link href="/seller/goods" className={buttonVariants({ variant: "outline" })}>
                  {t("viewDrafts")}
                </Link>
              </CardContent>
            </Card>
          )}
          {reviewItems.length > 0 && (
            <div className="grid items-stretch gap-4 xl:grid-cols-2">
              {reviewItems.map((item) => (
                <Card key={item.id} className="h-full rounded-xl border-border/80 bg-card shadow-none">
                  <CardContent className="flex h-full flex-col gap-4 p-5 sm:p-6">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
                        <Package className="size-[18px]" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={item.status === "REJECTED" ? "destructive" : "secondary"} className="gap-1">
                            {item.status === "REJECTED" ? (
                              <CircleX className="size-3.5" aria-hidden="true" />
                            ) : (
                              <Clock3 className="size-3.5" aria-hidden="true" />
                            )}
                            {t(`statuses.${item.status}`)}
                          </Badge>
                          <Badge variant="secondary" className="font-normal">
                            {goodsT(`categories.${item.categoryDetails.category}`)}
                          </Badge>
                          <Badge variant="outline" className="font-normal">
                            {goodsT(`offers.${item.offer.type}`)}
                          </Badge>
                        </div>
                        <h2 className="line-clamp-2 wrap-break-word font-semibold leading-5">{item.title}</h2>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3">
                      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                        {item.cityName}, {item.stateName}
                      </p>
                      <p className="flex items-center gap-1.5 font-semibold">
                        <Tag className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        {formatInrAmount(
                          item.offer.type === "SALE" ? item.offer.askingPriceInr : item.offer.priceInr,
                          locale,
                        )}
                        {item.offer.type === "RENT" && (
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            {goodsT(`periods.${item.offer.period}`)}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <p className="flex items-center gap-1.5">
                        <CalendarDays className="size-3.5" aria-hidden="true" />
                        {t("updated", {
                          date: new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
                            new Date(item.updatedAt),
                          ),
                        })}
                      </p>
                    </div>
                    {item.status === "REJECTED" && (
                      <Alert variant="destructive" className="rounded-lg py-3">
                        <CircleX aria-hidden="true" />
                        <AlertDescription className="whitespace-pre-wrap wrap-break-word text-sm">
                          <span className="font-medium">{t("reason")}: </span>
                          {item.moderationReason ?? t("reasonUnavailable")}
                        </AlertDescription>
                      </Alert>
                    )}
                    {item.status === "REJECTED" && (
                      <div className="border-t border-border pt-3">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={returnToDraft.isPending}
                          onClick={() => returnToDraft.mutate(item.id)}
                        >
                          <Pencil aria-hidden="true" />
                          {returnToDraft.isPending && returnToDraft.variables === item.id
                            ? t("returning")
                            : t("editRejected")}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          {reviews.hasNextPage && (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={reviews.isFetchingNextPage}
                onClick={() => void reviews.fetchNextPage()}
              >
                {reviews.isFetchingNextPage ? t("loading") : goodsT("loadMore")}
              </Button>
            </div>
          )}
        </section>
      )}
    </WorkspacePage>
  );
}

function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  const t = useTranslations("SellerGoods");
  return (
    <Alert variant="destructive" role="alert">
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        {retry && (
          <Button type="button" size="sm" variant="outline" onClick={retry}>
            {t("retry")}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
