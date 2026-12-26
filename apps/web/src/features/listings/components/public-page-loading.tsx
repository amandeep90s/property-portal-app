import { useTranslations } from "next-intl";

import { Skeleton } from "@/components/ui/skeleton";

import { PublicPageLayout } from "./public-page-layout";

export function PublicPageLoading() {
  const t = useTranslations("ListingDetail");
  return (
    <PublicPageLayout>
      <div role="status" aria-label={t("loading")} className="space-y-6">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-10 w-3/4 sm:h-12" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      </div>
    </PublicPageLayout>
  );
}
