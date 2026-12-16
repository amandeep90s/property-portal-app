import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { goodsPublicListQuerySchema } from "@repo/contracts";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatInrAmount } from "@/lib/format-inr";
import { DEFAULT_GOODS_CITY_NAME, DEFAULT_GOODS_STATE_CODE } from "./lib/goods-search-locations";
import { goodsDisplayDetails } from "./lib/goods-display-details";
import { listPublicGoods } from "./lib/server-goods-api";
import { GoodsSearchFilters } from "./goods-search-filters";

export async function GoodsListPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const names = [
    "page",
    "category",
    "offerType",
    "stateCode",
    "cityName",
    "minPriceInr",
    "maxPriceInr",
    "makeOrBrand",
    "minYear",
    "maxYear",
    "maxMileageKm",
    "sort",
  ] as const;
  const input = Object.fromEntries(
    names.flatMap((name) => {
      const value = searchParams[name];
      return value === undefined || (typeof value === "string" && !value.trim()) ? [] : [[name, value]];
    }),
  );
  const hasStateFilter = searchParams.stateCode !== undefined;
  const hasCityFilter = searchParams.cityName !== undefined;
  if (!hasStateFilter) input.stateCode = DEFAULT_GOODS_STATE_CODE;
  if (!hasCityFilter && !hasStateFilter) input.cityName = DEFAULT_GOODS_CITY_NAME;
  const parsed = goodsPublicListQuerySchema.safeParse(input);
  const filters = Object.fromEntries(
    names.map((name) => [name, typeof searchParams[name] === "string" ? searchParams[name] : undefined]),
  );
  if (!hasStateFilter) filters.stateCode = DEFAULT_GOODS_STATE_CODE;
  if (!hasCityFilter && !hasStateFilter) filters.cityName = DEFAULT_GOODS_CITY_NAME;
  const [results, t, fields, locale] = await Promise.all([
    parsed.success ? listPublicGoods(parsed.data) : Promise.resolve(null),
    getTranslations("GoodsPublic"),
    getTranslations("SellerGoods"),
    getLocale(),
  ]);

  const filterParams = new URLSearchParams();
  if (parsed.success) {
    for (const name of names) {
      if (name === "page") continue;
      const value = parsed.data[name];
      if (value !== undefined) filterParams.set(name, String(value));
    }
    if (searchParams.stateCode === "") filterParams.set("stateCode", "");
    if (searchParams.cityName === "") filterParams.set("cityName", "");
  }
  const suffix = filterParams.toString();
  const page = parsed.success ? parsed.data.page : 1;

  return (
    <main className="mx-auto flex w-full container flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="space-y-3 border-b border-border pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
      </header>
      <GoodsSearchFilters key={JSON.stringify(searchParams)} filters={filters} />
      {!parsed.success && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{t("invalidFilters")}</AlertDescription>
        </Alert>
      )}
      {results &&
        (results.items.length === 0 ? (
          <p className="rounded-xl border border-border p-6 text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {results.items.map((item) => (
              <Card key={item.id} className="gap-0 rounded-xl py-0 shadow-none">
                <MarketplacePlaceholderImage kind="goods" className="aspect-[16/9]" />
                <CardContent className="space-y-3 p-5">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="h-auto max-w-full whitespace-normal wrap-anywhere">
                      {t(`categories.${item.categoryDetails.category}`)}
                    </Badge>
                    <Badge variant="secondary" className="h-auto max-w-full whitespace-normal wrap-anywhere">
                      {t(item.offer.type === "SALE" ? "forSale" : "forRent")}
                    </Badge>
                  </div>
                  <h2 className="text-lg font-semibold wrap-anywhere">
                    <Link className="underline-offset-4 hover:underline" href={`/goods/${item.id}`}>
                      {item.title}
                    </Link>
                  </h2>
                  <p className="text-sm text-muted-foreground wrap-anywhere">
                    {item.cityName}, {item.stateName}
                  </p>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {t(item.offer.type === "SALE" ? "askingPrice" : "rentalRate")}
                    </p>
                    <p className="font-medium">
                      {formatInrAmount(
                        item.offer.type === "SALE" ? item.offer.askingPriceInr : item.offer.priceInr,
                        locale,
                      )}
                      {item.offer.type === "RENT" && ` / ${t(`periods.${item.offer.period}`)}`}
                    </p>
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
    </main>
  );
}
