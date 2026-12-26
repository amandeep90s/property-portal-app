import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { goodsPublicListQuerySchema } from "@repo/contracts";
import { MarketplaceCardArrowLink, marketplaceCardTitleLinkClassName } from "@/components/marketplace/card-arrow-link";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PublicPageLayout } from "@/features/listings/components/public-page-layout";
import { formatInrAmount } from "@/lib/format-inr";

import { GoodsSearchFilters } from "./goods-search-filters";
import { goodsDisplayDetails } from "./lib/goods-display-details";
import { goodsFilterKeys, goodsSearchInput } from "./lib/goods-search";
import { listPublicGoods } from "./lib/server-goods-api";

export async function GoodsListPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const parsed = goodsPublicListQuerySchema.safeParse(goodsSearchInput(searchParams));
  const [results, t, fields, locale] = await Promise.all([
    parsed.success ? listPublicGoods(parsed.data) : Promise.resolve(null),
    getTranslations("GoodsPublic"),
    getTranslations("SellerGoods"),
    getLocale(),
  ]);

  const filterParams = new URLSearchParams();
  if (parsed.success) {
    for (const name of goodsFilterKeys) {
      const value = parsed.data[name];
      if (value !== undefined) filterParams.set(name, String(value));
    }
    if (searchParams.stateCode === "") filterParams.set("stateCode", "");
    if (searchParams.cityName === "") filterParams.set("cityName", "");
  }
  const suffix = filterParams.toString();
  const page = parsed.success ? parsed.data.page : 1;

  return (
    <PublicPageLayout>
      <header className="space-y-4 border-b border-border pb-8">
        <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">{t("description")}</p>
      </header>
      <GoodsSearchFilters />
      {!parsed.success && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{t("invalidFilters")}</AlertDescription>
        </Alert>
      )}
      {results &&
        (results.items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center text-sm leading-7 text-muted-foreground">
            {t("empty")}
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {results.items.map((item) => (
              <Card
                key={item.id}
                className="group/card gap-0 rounded-2xl border border-border/70 py-0 shadow-none ring-0 transition-colors hover:border-primary/40"
              >
                <MarketplacePlaceholderImage kind="goods" className="aspect-video" />
                <CardContent className="space-y-3 p-5">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="h-auto max-w-full whitespace-normal wrap-anywhere">
                      {t(`categories.${item.categoryDetails.category}`)}
                    </Badge>
                    <Badge variant="secondary" className="h-auto max-w-full whitespace-normal wrap-anywhere">
                      {t(item.offer.type === "SALE" ? "forSale" : "forRent")}
                    </Badge>
                  </div>
                  <h2
                    id={`goods-title-${item.id}`}
                    className="text-xl leading-7 font-semibold tracking-tight wrap-anywhere"
                  >
                    <Link href={`/goods/${item.id}`} className={marketplaceCardTitleLinkClassName}>
                      {item.title}
                    </Link>
                  </h2>
                  <p className="text-sm text-muted-foreground wrap-anywhere">
                    {item.cityName}, {item.stateName}
                  </p>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        {t(item.offer.type === "SALE" ? "askingPrice" : "rentalRate")}
                      </p>
                      <p className="font-semibold tabular-nums">
                        {formatInrAmount(
                          item.offer.type === "SALE" ? item.offer.askingPriceInr : item.offer.priceInr,
                          locale,
                        )}
                        {item.offer.type === "RENT" && ` / ${t(`periods.${item.offer.period}`)}`}
                      </p>
                    </div>
                    <MarketplaceCardArrowLink href={`/goods/${item.id}`} titleId={`goods-title-${item.id}`} />
                  </div>
                  <dl className="grid gap-2 text-sm sm:grid-cols-2">
                    <div className="min-w-0">
                      <dt className="text-muted-foreground">{t("condition")}</dt>
                      <dd className="wrap-anywhere">{item.condition}</dd>
                    </div>
                    {goodsDisplayDetails(item.categoryDetails, locale).map(({ name, value }) => (
                      <div key={name} className="min-w-0">
                        <dt className="text-muted-foreground">{fields(`fields.${name}`)}</dt>
                        <dd className="wrap-anywhere">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
              </Card>
            ))}
          </div>
        ))}
      {results && (
        <nav aria-label={t("pagination")} className="flex flex-wrap gap-3">
          {page > 1 && (
            <Link
              className={buttonVariants({ variant: "outline" })}
              href={`/goods?${suffix ? `${suffix}&` : ""}page=${page - 1}`}
            >
              {t("previous")}
            </Link>
          )}
          {results.hasMore && page < 10000 && (
            <Link
              className={buttonVariants({ variant: "outline" })}
              href={`/goods?${suffix ? `${suffix}&` : ""}page=${page + 1}`}
            >
              {t("next")}
            </Link>
          )}
        </nav>
      )}
    </PublicPageLayout>
  );
}
