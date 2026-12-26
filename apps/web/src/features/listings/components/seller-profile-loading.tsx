import { useTranslations } from "next-intl";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { PublicPageLayout } from "./public-page-layout";

export function SellerProfileLoading() {
  const t = useTranslations("SellerProfile");
  return (
    <PublicPageLayout>
      <div role="status" aria-label={t("loading")} className="space-y-8">
        <div className="space-y-4 border-b border-border pb-8">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Card key={index} className="gap-0 rounded-2xl border border-border/70 py-0 shadow-none ring-0">
              <Skeleton className="aspect-16/11 w-full rounded-none" />
              <CardContent className="flex flex-col gap-5 p-5">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-7 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </PublicPageLayout>
  );
}
