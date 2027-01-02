import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { MarketplaceCardArrowLink, marketplaceCardTitleLinkClassName } from "@/components/marketplace/card-arrow-link";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PublicPageLayout } from "@/features/listings/components/public-page-layout";
import { getLocalities } from "@/features/listings/lib/server-listing-api";
import { formatInrAmount } from "@/lib/format-inr";

import { ServiceListFilters } from "./components/service-list-filters";
import { listPublicServiceCategories, listPublicServices } from "./lib/server-services-api";
import { ServiceError } from "./service-error";

const publicDataDeadlineMs = 10_000;

async function withPublicDataDeadline<T>(promise: Promise<T>): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error("Public service data request timed out.")), publicDataDeadlineMs);
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

export async function ServiceListPage({
  page,
  categoryId,
  localityId,
}: {
  page: number;
  categoryId?: string;
  localityId?: string;
}) {
  const [t, locale] = await Promise.all([getTranslations("Services"), getLocale()]);
  let data: Awaited<ReturnType<typeof listPublicServices>>;
  let categories: Awaited<ReturnType<typeof listPublicServiceCategories>>;
  let localities: Awaited<ReturnType<typeof getLocalities>>;
  try {
    [data, categories, localities] = await withPublicDataDeadline(
      Promise.all([
        listPublicServices({ page, categoryId, localityId }),
        listPublicServiceCategories(),
        getLocalities({ countryCode: "IN", stateCode: "PB", cityName: "Pathankot" }),
      ]),
    );
  } catch {
    return <ServiceError />;
  }
  const results = data;
  const filterSearch = new URLSearchParams();
  if (categoryId) filterSearch.set("categoryId", categoryId);
  if (localityId) filterSearch.set("localityId", localityId);
  const filterSuffix = filterSearch.toString();
  return (
    <PublicPageLayout>
      <header className="space-y-4 border-b border-border pb-8">
        <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">{t("description")}</p>
      </header>
      <ServiceListFilters categories={categories} localities={localities} />
      {results.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center text-sm leading-7 text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {results.items.map((service) => (
            <Card
              key={service.id}
              className="group/card gap-0 rounded-2xl border border-border/70 py-0 shadow-none ring-0 transition-colors hover:border-primary/40"
            >
              <MarketplacePlaceholderImage kind="service" className="aspect-video" />
              <CardContent className="space-y-3 p-5">
                <Badge variant="outline" className="h-auto max-w-full whitespace-normal wrap-anywhere">
                  {service.category.name}
                </Badge>
                <h2
                  id={`service-title-${service.id}`}
                  className="text-xl leading-7 font-semibold tracking-tight wrap-anywhere"
                >
                  <Link href={`/services/${service.id}`} className={marketplaceCardTitleLinkClassName}>
                    {service.title}
                  </Link>
                </h2>
                <p className="text-sm text-muted-foreground wrap-anywhere">
                  {service.provider.businessName || service.provider.fullName} · {service.provider.cityName}
                </p>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                  <p className="text-sm font-medium">
                    {service.startingPrice === null
                      ? t("priceOnRequest")
                      : t(`priceTypes.${service.priceType}`, {
                          amount: formatInrAmount(String(service.startingPrice), locale),
                        })}
                  </p>
                  <MarketplaceCardArrowLink href={`/services/${service.id}`} titleId={`service-title-${service.id}`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <nav aria-label={t("pagination")} className="flex flex-wrap items-center justify-between gap-3">
        {page > 1 ? (
          <Link
            className={buttonVariants({ variant: "outline" })}
            href={`/services?${filterSuffix ? `${filterSuffix}&` : ""}page=${page - 1}`}
          >
            <ArrowLeft aria-hidden="true" />
            {t("previous")}
          </Link>
        ) : (
          <Button type="button" variant="outline" disabled>
            <ArrowLeft aria-hidden="true" />
            {t("previous")}
          </Button>
        )}
        {results.hasMore && page < 10000 && (
          <Link
            className={buttonVariants({ variant: "outline" })}
            href={`/services?${filterSuffix ? `${filterSuffix}&` : ""}page=${page + 1}`}
          >
            {t("next")}
            <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </nav>
    </PublicPageLayout>
  );
}
