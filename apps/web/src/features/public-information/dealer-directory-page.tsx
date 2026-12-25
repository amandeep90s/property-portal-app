import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2, MapPin } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PublicPageLayout } from "@/features/listings/components/public-page-layout";
import { buttonVariants } from "@/components/ui/button";
import { publicDealerDirectoryQuerySchema } from "@repo/contracts";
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
      <header className="max-w-3xl space-y-4 border-b border-border pb-8">
        <p className="editorial-kicker text-muted-foreground">{t("eyebrow")}</p>
        <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="text-lg leading-8 text-muted-foreground">{t("description")}</p>
      </header>

      {directory.items.length ? (
        <ul className="grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {directory.items.map((dealer) => (
            <li key={dealer.username} className="flex min-w-0 flex-col border-t border-border pt-5">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-muted/30 text-muted-foreground"
                >
                  <Building2 className="size-5" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h2 className="text-lg font-medium wrap-anywhere">
                    <Link
                      href={`/sellers/${encodeURIComponent(dealer.username)}`}
                      className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {dealer.businessName || dealer.fullName}
                    </Link>
                  </h2>
                  {dealer.businessName && <p className="text-sm text-muted-foreground">{dealer.fullName}</p>}
                </div>
              </div>
              <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{[dealer.cityName, dealer.stateName].join(", ")}</span>
              </p>
              {dealer.businessType && <p className="mt-2 text-sm text-muted-foreground">{dealer.businessType}</p>}
              {dealer.bio && <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted-foreground">{dealer.bio}</p>}
              <Link
                href={`/sellers/${encodeURIComponent(dealer.username)}`}
                className="mt-5 inline-flex w-fit items-center gap-2 text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                {t("viewProfile")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-t border-border py-8 text-sm text-muted-foreground">{t("empty")}</p>
      )}

      {(query.page > 1 || directory.hasMore) && (
        <nav
          aria-label={t("paginationLabel")}
          className="flex items-center justify-between border-t border-border pt-5"
        >
          {query.page > 1 ? (
            <Link href={`/agents-dealers?page=${query.page - 1}`} className={buttonVariants({ variant: "outline" })}>
              <ArrowLeft aria-hidden="true" />
              {t("previousPage")}
            </Link>
          ) : (
            <span />
          )}
          {directory.hasMore && (
            <Link href={`/agents-dealers?page=${query.page + 1}`} className={buttonVariants({ variant: "outline" })}>
              {t("nextPage")}
              <ArrowRight aria-hidden="true" />
            </Link>
          )}
        </nav>
      )}
    </PublicPageLayout>
  );
}
