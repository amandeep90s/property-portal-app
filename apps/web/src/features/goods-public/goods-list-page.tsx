import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { goodsPublicListQuerySchema } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatInrAmount } from "@/lib/format-inr";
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
    "sort",
  ] as const;
  const input = Object.fromEntries(
    names.flatMap((name) => {
      const value = searchParams[name];
      return value === undefined || (typeof value === "string" && !value.trim()) ? [] : [[name, value]];
    }),
  );
  const parsed = goodsPublicListQuerySchema.safeParse(input);
  const filters = Object.fromEntries(
    names.map((name) => [name, typeof searchParams[name] === "string" ? searchParams[name] : undefined]),
  );
  const [results, t, locale] = await Promise.all([
    parsed.success ? listPublicGoods(parsed.data) : Promise.resolve(null),
    getTranslations("GoodsPublic"),
    getLocale(),
  ]);

  const filterParams = new URLSearchParams();
  if (parsed.success) {
    for (const name of names) {
      if (name === "page") continue;
      const value = parsed.data[name];
      if (value !== undefined) filterParams.set(name, String(value));
    }
  }
  const suffix = filterParams.toString();
  const page = parsed.success ? parsed.data.page : 1;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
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
          <div className="grid gap-4 md:grid-cols-2">
            {results.items.map((item) => (
              <Card key={item.id} className="rounded-xl shadow-none">
                <CardContent className="space-y-3 p-5">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">{t(`categories.${item.categoryDetails.category}`)}</Badge>
                    <Badge variant="secondary">{t(item.offer.type === "SALE" ? "forSale" : "forRent")}</Badge>
                  </div>
                  <h2 className="text-lg font-semibold wrap-anywhere">
                    <Link className="underline-offset-4 hover:underline" href={`/goods/${item.id}`}>
                      {item.title}
                    </Link>
                  </h2>
                  <p className="text-sm text-muted-foreground wrap-anywhere">
                    {item.cityName}, {item.stateName}
                  </p>
                  <p className="font-medium">
                    {formatInrAmount(
                      item.offer.type === "SALE" ? item.offer.askingPriceInr : item.offer.priceInr,
                      locale,
                    )}
                    {item.offer.type === "RENT" && ` / ${t(`periods.${item.offer.period}`)}`}
                  </p>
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
