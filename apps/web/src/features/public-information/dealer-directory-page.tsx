import { ArrowLeft, ArrowRight, Building2 } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { publicDealerDirectoryQuerySchema } from "@repo/contracts";
import { Button, buttonVariants } from "@/components/ui/button";
import { PublicPageLayout } from "@/features/listings/components/public-page-layout";

import { DealerCard } from "./components/dealer-card";
import { listPublicDealers } from "./lib/server-dealer-directory-api";

type DealerDirectoryPageProps = {
  searchParams: Promise<{ page?: string }>;
};

export async function DealerDirectoryPage({ searchParams }: DealerDirectoryPageProps) {
  const [params, t] = await Promise.all([searchParams, getTranslations("DealerDirectory")]);
  const query = publicDealerDirectoryQuerySchema.parse({ page: params.page, pageSize: 12 });
  const directory = await listPublicDealers(query);

  return (
    <PublicPageLayout>
      <header className="relative overflow-hidden rounded-3xl border border-primary/15 bg-gradient-to-br from-primary/10 via-card to-card px-6 py-10 shadow-sm sm:px-10 sm:py-12 lg:px-14 lg:py-14">
        <div aria-hidden="true" className="absolute -top-16 -right-20 size-64 rounded-full border border-primary/10" />
        <div aria-hidden="true" className="absolute -top-8 -right-12 size-48 rounded-full border border-primary/10" />
        <div className="relative max-w-3xl space-y-5">
          <p className="editorial-kicker text-primary">{t("eyebrow")}</p>
          <h1 className="max-w-2xl font-heading text-4xl leading-[1.08] font-medium tracking-tight sm:text-5xl lg:text-6xl">
            {t("title")}
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            {t("description")}
          </p>
        </div>
      </header>

      <section aria-labelledby="dealer-directory-heading" className="space-y-6">
        <div className="flex flex-col gap-2 border-b border-border/70 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <p className="editorial-kicker text-muted-foreground">{t("directoryLabel")}</p>
            <h2 id="dealer-directory-heading" className="font-heading text-2xl font-medium tracking-tight sm:text-3xl">
              {t("directoryHeading")}
            </h2>
          </div>
          {directory.items.length > 0 && <p className="text-sm text-muted-foreground">{t("alphabeticalOrder")}</p>}
        </div>

        {directory.items.length ? (
          <ul className="grid items-stretch gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {directory.items.map((dealer) => {
              const displayName = dealer.businessName || dealer.fullName;
              return (
                <li key={dealer.username} className="min-w-0">
                  <DealerCard
                    dealer={dealer}
                    copy={{
                      profileType: t("profileType"),
                      verifiedLabel: t("identityVerified"),
                      viewProfile: t("viewProfile"),
                      viewProfileFor: t("viewProfileFor", { name: displayName }),
                    }}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
            <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-primary/5 text-primary">
              <Building2 className="size-5" aria-hidden="true" />
            </span>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">{t("empty")}</p>
          </div>
        )}
      </section>

      {(query.page > 1 || directory.hasMore) && (
        <nav
          aria-label={t("paginationLabel")}
          className="flex items-center justify-between border-t border-border/70 pt-5"
        >
          {query.page > 1 ? (
            <Link href={`/dealers?page=${query.page - 1}`} className={buttonVariants({ variant: "outline" })}>
              <ArrowLeft aria-hidden="true" />
              {t("previousPage")}
            </Link>
          ) : (
            <Button type="button" variant="outline" disabled>
              <ArrowLeft aria-hidden="true" />
              {t("previousPage")}
            </Button>
          )}
          {directory.hasMore && (
            <Link href={`/dealers?page=${query.page + 1}`} className={buttonVariants({ variant: "outline" })}>
              {t("nextPage")}
              <ArrowRight aria-hidden="true" />
            </Link>
          )}
        </nav>
      )}
    </PublicPageLayout>
  );
}
