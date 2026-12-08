import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PublicPageLayout } from "./public-page-layout";

export function PublicPageLoading() {
  const t = useTranslations("ListingDetail");
  return (
    <PublicPageLayout>
      <div role="status" aria-label={t("loading")} className="space-y-6">
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-5 w-1/2" />
        <Card>
          <CardContent className="space-y-4">
            <Skeleton className="aspect-video w-full" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-5 w-1/2" />
          </CardContent>
        </Card>
      </div>
    </PublicPageLayout>
  );
}
