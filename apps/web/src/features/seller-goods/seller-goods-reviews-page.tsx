"use client";

import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { WorkspacePage } from "@/components/layout/workspace-page";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatInrAmount } from "@/lib/format-inr";
import { goodsApi } from "./lib/goods-api";
import { useSellerGoodsAccess } from "./lib/use-seller-goods-access";

export function SellerGoodsReviewsPage() {
  const t = useTranslations("SellerGoodsReviews");
  const goodsT = useTranslations("SellerGoods");
  const locale = useLocale();
  const router = useRouter();
  const client = useQueryClient();
  const { session, profile, userId, canManage } = useSellerGoodsAccess();
  const reviews = useInfiniteQuery({
    queryKey: ["seller-goods-reviews", userId],
    queryFn: ({ pageParam }) => goodsApi.listReviews(pageParam),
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
            <Card className="border-dashed shadow-none">
              <CardContent className="space-y-4 p-6">
                <p className="text-sm text-muted-foreground">{t("empty")}</p>
                <Link href="/seller/goods" className={buttonVariants({ variant: "outline" })}>
                  {t("viewDrafts")}
                </Link>
              </CardContent>
            </Card>
          )}
          {reviewItems.length > 0 && (
            <div className="grid gap-3 lg:grid-cols-2">
              {reviewItems.map((item) => (
                <Card key={item.id} className="border-border shadow-none">
                  <CardContent className="grid content-start gap-3 p-4">
                    <div className="min-w-0 space-y-2.5">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant={item.status === "REJECTED" ? "destructive" : "secondary"}>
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
                      {item.status === "REJECTED" && (
                        <p className="whitespace-pre-wrap wrap-break-word text-sm">
                          <span className="font-medium">{t("reason")}: </span>
                          {item.moderationReason ?? t("reasonUnavailable")}
                        </p>
                      )}
                    </div>
                    {item.status === "REJECTED" && (
                      <div className="border-t border-border pt-3">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={returnToDraft.isPending}
                          onClick={() => returnToDraft.mutate(item.id)}
                        >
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
            <Button
              type="button"
              variant="outline"
              disabled={reviews.isFetchingNextPage}
              onClick={() => void reviews.fetchNextPage()}
            >
              {reviews.isFetchingNextPage ? t("loading") : goodsT("loadMore")}
            </Button>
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
