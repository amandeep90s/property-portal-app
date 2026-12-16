import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatInrAmount } from "@/lib/format-inr";
import { listPublicServiceCategories, listPublicServices } from "./lib/server-services-api";
import { getLocalities } from "@/features/listings/lib/server-listing-api";
import { ServiceListFilters } from "./components/service-list-filters";

export async function ServiceListPage({
  page,
  categoryId,
  localityId,
}: {
  page: number;
  categoryId?: string;
  localityId?: string;
}) {
  const [results, categories, localities, t, locale] = await Promise.all([
    listPublicServices({ page, categoryId, localityId }),
    listPublicServiceCategories(),
    getLocalities({ countryCode: "IN", stateCode: "PB", cityName: "Pathankot" }),
    getTranslations("Services"),
    getLocale(),
  ]);
  const filterSearch = new URLSearchParams();
  if (categoryId) filterSearch.set("categoryId", categoryId);
  if (localityId) filterSearch.set("localityId", localityId);
  const filterSuffix = filterSearch.toString();
  return (
    <main className="mx-auto flex w-full container flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="space-y-3 border-b border-border pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
      </header>
      <ServiceListFilters
        categoryId={categoryId}
        localityId={localityId}
        categories={categories}
        localities={localities}
      />
      {results.items.length === 0 ? (
        <p className="rounded-xl border border-border p-6 text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {results.items.map((service) => (
            <Card key={service.id} className="gap-0 rounded-xl py-0 shadow-none">
              <MarketplacePlaceholderImage kind="service" className="aspect-[16/9]" />
              <CardContent className="space-y-3 p-5">
                <Badge variant="outline" className="h-auto max-w-full whitespace-normal wrap-anywhere">
                  {service.category.name}
                </Badge>
                <h2 className="text-lg font-semibold wrap-anywhere">
                  <Link className="underline-offset-4 hover:underline" href={`/services/${service.id}`}>
                    {service.title}
                  </Link>
                </h2>
                <p className="text-sm text-muted-foreground wrap-anywhere">
                  {service.provider.businessName || service.provider.fullName} · {service.provider.cityName}
                </p>
                <p className="text-sm font-medium">
                  {service.startingPrice === null
                    ? t("priceOnRequest")
                    : t(`priceTypes.${service.priceType}`, {
                        amount: formatInrAmount(String(service.startingPrice), locale),
                      })}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <nav aria-label={t("pagination")} className="flex flex-wrap gap-3">
        {page > 1 && (
          <Link
            className={buttonVariants({ variant: "outline" })}
            href={`/services?${filterSuffix ? `${filterSuffix}&` : ""}page=${page - 1}`}
          >
            {t("previous")}
          </Link>
        )}
        {results.hasMore && page < 10000 && (
          <Link
            className={buttonVariants({ variant: "outline" })}
            href={`/services?${filterSuffix ? `${filterSuffix}&` : ""}page=${page + 1}`}
          >
            {t("next")}
          </Link>
        )}
      </nav>
    </main>
  );
}
