import { useTranslations } from "next-intl";

import { Skeleton } from "@/components/ui/skeleton";

export function GoodsLoading() {
  const t = useTranslations("GoodsPublic");
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div role="status" aria-label={t("loading")} className="space-y-6">
        <Skeleton className="h-9 w-3/4 max-w-md" />
        <Skeleton className="h-5 w-1/2 max-w-sm" />
        <Skeleton className="h-40 w-full" />
      </div>
    </main>
  );
}
