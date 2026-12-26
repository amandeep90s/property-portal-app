import { getTranslations } from "next-intl/server";

import { PublicPageLayout } from "@/features/listings/components/public-page-layout";

export default async function Loading() {
  const t = await getTranslations("DealerDirectory");

  return (
    <PublicPageLayout>
      <div role="status" aria-live="polite" className="space-y-8">
        <span className="sr-only">{t("loading")}</span>
        <div aria-hidden="true" className="space-y-5 rounded-3xl border border-border/70 bg-card px-6 py-10 sm:px-10">
          <div className="h-3 w-32 animate-pulse rounded bg-muted" />
          <div className="h-12 max-w-xl animate-pulse rounded bg-muted" />
          <div className="h-5 max-w-2xl animate-pulse rounded bg-muted" />
          <div className="h-5 max-w-lg animate-pulse rounded bg-muted" />
        </div>
        <div aria-hidden="true" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="space-y-5 rounded-xl border border-border/70 bg-card p-6">
              <div className="size-16 animate-pulse rounded-2xl bg-muted" />
              <div className="h-6 w-3/4 animate-pulse rounded bg-muted" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
              <div className="h-16 animate-pulse rounded bg-muted" />
            </div>
          ))}
        </div>
      </div>
    </PublicPageLayout>
  );
}
