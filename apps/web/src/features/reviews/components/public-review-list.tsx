"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { AlertCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Rating } from "@/components/ui/rating";
import { Skeleton } from "@/components/ui/skeleton";

import { reviewsApi } from "../lib/reviews-api";

const pageSize = 5;

type ReviewListTarget =
  | { type: "listing"; listingId: string }
  | { type: "profile"; username: string }
  | { type: "service"; serviceId: string };

export function PublicReviewList({ target }: { target: ReviewListTarget }) {
  const t = useTranslations("PublicReviews");
  const locale = useLocale();
  const query = useInfiniteQuery({
    queryKey:
      target.type === "listing"
        ? ["listing-reviews", target.listingId]
        : target.type === "profile"
          ? ["profile-reviews", target.username]
          : ["service-reviews", target.serviceId],
    queryFn: ({ pageParam }) => {
      const query = { page: pageParam, pageSize };
      if (target.type === "listing") return reviewsApi.listForListing(target.listingId, query);
      if (target.type === "profile") return reviewsApi.listForProfile(target.username, query);
      return reviewsApi.listForService(target.serviceId, query);
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.hasMore && lastPage.page < 10_000 ? lastPage.page + 1 : undefined),
    retry: false,
  });
  const reviews = query.data?.pages.flatMap((page) => page.items) ?? [];
  const summary = query.data?.pages[0];

  return (
    <section aria-labelledby="public-reviews-title" className="space-y-5 border-t border-border pt-6">
      <header className="space-y-2">
        <h2 id="public-reviews-title" className="text-lg font-semibold">
          {t("title")}
        </h2>
        <p className="text-sm leading-6 text-muted-foreground">{t("description")}</p>
        {summary && summary.totalApproved > 0 && summary.averageRating !== null && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Rating rating={summary.averageRating} size="sm" showValue />
            <span className="text-sm text-muted-foreground">
              {t("summary", {
                rating: summary.averageRating.toLocaleString(locale, { maximumFractionDigits: 1 }),
                count: summary.totalApproved.toLocaleString(locale),
              })}
            </span>
          </div>
        )}
      </header>

      {query.isPending && (
        <div role="status" aria-label={t("loading")} className="space-y-4">
          {Array.from({ length: 2 }, (_, index) => (
            <div key={index} className="space-y-3 border-b border-border py-4">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ))}
        </div>
      )}

      {query.isError && reviews.length === 0 && (
        <ReviewLoadError
          title={t("loadErrorTitle")}
          description={t("loadError")}
          retryLabel={t("retry")}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.isSuccess && reviews.length === 0 && !query.hasNextPage && (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      )}

      {reviews.length > 0 && (
        <ol className="divide-y divide-border">
          {reviews.map((review) => (
            <li key={review.id} className="py-5 first:pt-1 last:pb-0">
              <article className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <p className="font-medium wrap-anywhere">
                      {review.reviewer?.fullName || review.reviewer?.username || t("anonymousReviewer")}
                    </p>
                    {target.type === "profile" && <Badge variant="outline">{t(`context.${review.contextType}`)}</Badge>}
                  </div>
                  <time dateTime={review.createdAt} className="text-sm text-muted-foreground">
                    {new Intl.DateTimeFormat(locale, {
                      dateStyle: "medium",
                      timeZone: "UTC",
                    }).format(new Date(review.createdAt))}
                  </time>
                </div>
                <span role="img" aria-label={t("ratingOption", { rating: review.rating })}>
                  <Rating rating={review.rating} size="sm" />
                </span>
                {review.review && <p className="text-sm leading-6 whitespace-pre-wrap">{review.review}</p>}
              </article>
            </li>
          ))}
        </ol>
      )}

      {query.isFetchNextPageError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{t("loadError")}</AlertDescription>
        </Alert>
      )}

      {query.hasNextPage && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? t("loadingMore") : query.isFetchNextPageError ? t("retry") : t("loadMore")}
          </Button>
        </div>
      )}
    </section>
  );
}

function ReviewLoadError({
  title,
  description,
  retryLabel,
  onRetry,
}: {
  title: string;
  description: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <Alert variant="destructive">
      <AlertCircle aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{description}</span>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
