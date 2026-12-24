"use client";

import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { WorkspacePage } from "@/components/layout/workspace-page";

import { useState } from "react";
import Link from "next/link";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { ApiClientError } from "@repo/api-client";
import type { SellerGoodsLifecycleAction } from "@repo/contracts";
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
import { formatInrAmount } from "@/lib/format-inr";
import { goodsApi } from "./lib/goods-api";
import { useSellerGoodsAccess } from "./lib/use-seller-goods-access";

type Selection = { id: string; title: string; action: SellerGoodsLifecycleAction["action"] };

export function SellerGoodsListingsPage() {
  const t = useTranslations("SellerGoodsListings");
  const goodsT = useTranslations("SellerGoods");
  const locale = useLocale();
  const client = useQueryClient();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [saved, setSaved] = useState(false);
  const { session, profile, userId, canManage } = useSellerGoodsAccess();
  const listings = useInfiniteQuery({
    queryKey: ["seller-goods-listings", userId],
    queryFn: ({ pageParam }) => goodsApi.listListings(pageParam),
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
        <Card className="border-border shadow-none">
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
            <Card className="border-dashed shadow-none">
              <CardContent className="space-y-4 p-6">
                <p className="text-sm text-muted-foreground">{t("empty")}</p>
                <Link href="/seller/goods/reviews" className={buttonVariants({ variant: "outline" })}>
                  {t("viewReviews")}
                </Link>
              </CardContent>
            </Card>
          )}
          {listingItems.length > 0 && (
            <div className="grid gap-3 lg:grid-cols-2">
              {listingItems.map((item) => (
                <Card key={item.id} className="border-border shadow-none">
                  <CardContent className="grid content-start gap-3 p-4">
                    <div className="min-w-0 space-y-2.5">
                      <div className="flex flex-wrap gap-2">
                        <Badge
                          variant={
                            item.status === "PUBLISHED"
                              ? "default"
                              : item.status === "EXPIRED"
                                ? "secondary"
                                : "outline"
                          }
                        >
                          {t(`statuses.${item.status}`)}
                        </Badge>
                        <Badge variant="secondary">{goodsT(`categories.${item.categoryDetails.category}`)}</Badge>
                        <Badge variant="outline">{goodsT(`offers.${item.offer.type}`)}</Badge>
                      </div>
                      <h2 className="line-clamp-2 wrap-break-word font-semibold">{item.title}</h2>
                      <p className="text-sm text-muted-foreground">
                        {item.cityName}, {item.stateName} ·{" "}
                        {formatInrAmount(
                          item.offer.type === "SALE" ? item.offer.askingPriceInr : item.offer.priceInr,
                          locale,
                        )}
                        {item.offer.type === "RENT" && ` ${goodsT(`periods.${item.offer.period}`)}`}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {t("updated", {
                          date: new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
                            new Date(item.updatedAt),
                          ),
                        })}
                      </p>
                      {item.expiresAt && (item.status === "PUBLISHED" || item.status === "PAUSED") && (
                        <p className="text-sm text-muted-foreground">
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
            <Button
              type="button"
              variant="outline"
              disabled={listings.isFetchingNextPage}
              onClick={() => void listings.fetchNextPage()}
            >
              {listings.isFetchingNextPage ? t("loading") : goodsT("loadMore")}
            </Button>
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
