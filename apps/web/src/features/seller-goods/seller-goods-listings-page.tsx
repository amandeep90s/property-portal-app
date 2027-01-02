"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  CalendarDays,
  CircleAlert,
  Clock3,
  MapPin,
  MessageSquareText,
  Package,
  Plus,
  Tag,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { ApiClientError } from "@repo/api-client";
import type { SellerGoodsLifecycleAction } from "@repo/contracts";
import { WorkspacePage } from "@/components/layout/workspace-page";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SellerListToolbar } from "@/features/seller-workspace/components/seller-list-toolbar";
import { SellerSectionNav } from "@/features/seller-workspace/components/seller-section-nav";
import { formatInrAmount } from "@/lib/format-inr";

import { goodsApi } from "./lib/goods-api";
import { useSellerGoodsAccess } from "./lib/use-seller-goods-access";

type Selection = { id: string; title: string; action: SellerGoodsLifecycleAction["action"] };

export function SellerGoodsListingsPage() {
  const t = useTranslations("SellerGoodsListings");
  const workspaceT = useTranslations("SellerWorkspace");
  const goodsT = useTranslations("SellerGoods");
  const locale = useLocale();
  const client = useQueryClient();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("UPDATED_DESC");
  const [saved, setSaved] = useState(false);
  const { session, profile, userId, canManage } = useSellerGoodsAccess();
  const listings = useInfiniteQuery({
    queryKey: ["seller-goods-listings", userId, search, sort],
    queryFn: ({ pageParam }) => goodsApi.listListings(pageParam, search, sort),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore && last.page < 10000 ? last.page + 1 : undefined),
    enabled: Boolean(userId && canManage),
    retry: false,
  });
  const change = useMutation({
    mutationFn: (selected: Selection) => goodsApi.changeLifecycle(selected.id, { action: selected.action }),
    onSuccess: async () => {
      setSelection(null);
      setSaved(true);
      await Promise.all([
        client.invalidateQueries({ queryKey: ["seller-goods-listings", userId] }),
        client.invalidateQueries({ queryKey: ["seller-goods-reviews", userId] }),
        client.invalidateQueries({ queryKey: ["seller-goods-drafts", userId] }),
      ]);
    },
  });
  const listingItems = listings.data?.pages.flatMap((page) => page.items) ?? [];

  function message(error: unknown, fallback: string) {
    if (error instanceof ApiClientError) {
      if (error.status === 401) return goodsT("signInRequired");
      if (error.status === 403) return goodsT("permissionFailed");
      if (error.status === 429) return goodsT("rateLimited");
    }
    return fallback;
  }

  function select(item: Selection) {
    change.reset();
    setSaved(false);
    setSelection(item);
  }

  return (
    <WorkspacePage>
      <WorkspacePageHeader title={t("title")} description={t("description")}>
        <Link href="/seller/goods/new" className={buttonVariants({ size: "sm" })}>
          <Plus aria-hidden="true" />
          {goodsT("create")}
        </Link>
      </WorkspacePageHeader>
      <SellerSectionNav
        label={workspaceT("navigationLabel")}
        activeKey="goodsManage"
        items={[
          { key: "goodsDrafts", href: "/seller/goods", label: workspaceT("goodsDrafts"), icon: Package },
          {
            key: "goodsReview",
            href: "/seller/goods/reviews",
            label: workspaceT("goodsReview"),
            icon: Clock3,
          },
          {
            key: "goodsManage",
            href: "/seller/goods/listings",
            label: workspaceT("goodsManage"),
            icon: BadgeCheck,
          },
          {
            key: "goodsEnquiries",
            href: "/seller/goods-enquiries",
            label: workspaceT("goodsEnquiries"),
            icon: MessageSquareText,
          },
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
          <SellerListToolbar
            query={search}
            onQueryChange={setSearch}
            sort={sort}
            onSortChange={setSort}
            total={listings.data?.pages[0]?.total ?? 0}
            sortOptions={[
              { value: "UPDATED_DESC", label: goodsT("sort.updatedNewest") },
              { value: "UPDATED_ASC", label: goodsT("sort.updatedOldest") },
              { value: "TITLE_ASC", label: goodsT("sort.titleAscending") },
              { value: "TITLE_DESC", label: goodsT("sort.titleDescending") },
            ]}
          />
          {saved && (
            <Alert role="status">
              <AlertDescription>{t("saved")}</AlertDescription>
            </Alert>
          )}
          {listings.isPending && (
            <div role="status" aria-label={t("loading")}>
              <Skeleton className="h-32 w-full" />
            </div>
          )}
          {listings.isError && (
            <ErrorState message={message(listings.error, t("loadFailed"))} retry={() => void listings.refetch()} />
          )}
          {listings.isSuccess && listings.data.pages.every((page) => page.items.length === 0) && (
            <Card className="rounded-xl border-dashed border-border/80 bg-card shadow-none">
              <CardContent className="space-y-4 p-6 sm:p-8">
                <p className="text-sm text-muted-foreground">{t("empty")}</p>
                <Link href="/seller/goods/reviews" className={buttonVariants({ variant: "outline" })}>
                  {t("viewReviews")}
                </Link>
              </CardContent>
            </Card>
          )}
          {listingItems.length > 0 && (
            <div className="grid items-stretch gap-4 xl:grid-cols-2">
              {listingItems.map((item) => (
                <Card key={item.id} className="h-full rounded-xl border-border/80 bg-card shadow-none">
                  <CardContent className="flex h-full flex-col gap-4 p-5 sm:p-6">
                    <div className="flex min-w-0 items-start gap-3">
                      {item.coverImage ? (
                        <span className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                          <Image src={item.coverImage.url} alt="" fill unoptimized className="object-cover" />
                        </span>
                      ) : (
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
                          <Package className="size-[18px]" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            className="gap-1"
                            variant={
                              item.status === "PUBLISHED"
                                ? "default"
                                : item.status === "EXPIRED"
                                  ? "secondary"
                                  : "outline"
                            }
                          >
                            {item.status === "PUBLISHED" ? (
                              <BadgeCheck className="size-3.5" aria-hidden="true" />
                            ) : item.status === "PAUSED" || item.status === "EXPIRED" ? (
                              <CircleAlert className="size-3.5" aria-hidden="true" />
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
                      {item.expiresAt && (item.status === "PUBLISHED" || item.status === "PAUSED") && (
                        <p className="flex items-center gap-1.5">
                          <Clock3 className="size-3.5" aria-hidden="true" />
                          {t("expires", {
                            date: new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
                              new Date(item.expiresAt),
                            ),
                          })}
                        </p>
                      )}
                    </div>
                    {(item.status === "PUBLISHED" || item.status === "PAUSED" || item.status === "EXPIRED") && (
                      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                        {(item.status === "PUBLISHED" || item.status === "PAUSED") && (
                          <>
                            <Button
                              size="sm"
                              type="button"
                              variant="outline"
                              disabled={change.isPending}
                              onClick={() =>
                                select({
                                  id: item.id,
                                  title: item.title,
                                  action: item.status === "PUBLISHED" ? "PAUSE" : "CONFIRM_AVAILABLE",
                                })
                              }
                            >
                              {t(item.status === "PUBLISHED" ? "actions.PAUSE" : "actions.CONFIRM_AVAILABLE")}
                            </Button>
                            <Button
                              size="sm"
                              type="button"
                              variant="outline"
                              disabled={change.isPending}
                              onClick={() =>
                                select({
                                  id: item.id,
                                  title: item.title,
                                  action: item.offer.type === "SALE" ? "MARK_SOLD" : "MARK_RENTED",
                                })
                              }
                            >
                              {t(item.offer.type === "SALE" ? "actions.MARK_SOLD" : "actions.MARK_RENTED")}
                            </Button>
                          </>
                        )}
                        {item.status === "EXPIRED" && (
                          <Button
                            size="sm"
                            type="button"
                            variant="outline"
                            disabled={change.isPending}
                            onClick={() => select({ id: item.id, title: item.title, action: "RENEW" })}
                          >
                            {t("actions.RENEW")}
                          </Button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          {listings.hasNextPage && (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={listings.isFetchingNextPage}
                onClick={() => void listings.fetchNextPage()}
              >
                {listings.isFetchingNextPage ? t("loading") : goodsT("loadMore")}
              </Button>
            </div>
          )}
        </section>
      )}
      <AlertDialog
        open={selection !== null}
        onOpenChange={(open) => {
          if (!open && !change.isPending) setSelection(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{selection && t("confirmTitle", { title: selection.title })}</AlertDialogTitle>
            <AlertDialogDescription>{selection && t(`confirmations.${selection.action}`)}</AlertDialogDescription>
          </AlertDialogHeader>
          {change.isError && <ErrorState message={message(change.error, t("changeFailed"))} />}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={change.isPending}>{t("cancel")}</AlertDialogCancel>
            <Button
              type="button"
              disabled={change.isPending || !selection}
              onClick={() => {
                if (selection) change.mutate(selection);
              }}
            >
              {change.isPending ? t("saving") : selection && t(`actions.${selection.action}`)}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
