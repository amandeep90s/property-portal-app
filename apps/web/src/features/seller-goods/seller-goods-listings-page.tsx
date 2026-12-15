"use client";

import { useState } from "react";
import Link from "next/link";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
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
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <header className="space-y-3 border-b border-border pb-7">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
          <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
        </header>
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
            {listings.data?.pages
              .flatMap((page) => page.items)
              .map((item) => (
                <Card key={item.id} className="border-border shadow-none">
                  <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline">{t(`statuses.${item.status}`)}</Badge>
                        <Badge variant="secondary">{goodsT(`categories.${item.categoryDetails.category}`)}</Badge>
                        <Badge variant="outline">{goodsT(`offers.${item.offer.type}`)}</Badge>
                      </div>
                      <h2 className="break-words font-semibold">{item.title}</h2>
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
                    {(item.status === "PUBLISHED" || item.status === "PAUSED") && (
                      <div className="flex flex-wrap gap-2">
                        <Button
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
                      </div>
                    )}
                    {item.status === "EXPIRED" && (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={change.isPending}
                        onClick={() => select({ id: item.id, title: item.title, action: "RENEW" })}
                      >
                        {t("actions.RENEW")}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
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
      </div>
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
    </main>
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
