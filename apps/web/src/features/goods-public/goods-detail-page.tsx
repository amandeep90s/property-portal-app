import { ArrowLeft, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PublicPageLayout } from "@/features/listings/components/public-page-layout";
import { formatInrAmount } from "@/lib/format-inr";

import { GoodsEnquiryDialog } from "./components/goods-enquiry-dialog";
import { goodsDisplayDetails } from "./lib/goods-display-details";
import { loadPublicGoods } from "./lib/public-goods-data";
import { getPublicGoodsImages } from "./lib/server-goods-api";

export async function GoodsDetailPage({ id }: { id: string }) {
  const [item, photos, t, fields, locale] = await Promise.all([
    loadPublicGoods(id),
    getPublicGoodsImages(id),
    getTranslations("GoodsPublic"),
    getTranslations("SellerGoods"),
    getLocale(),
  ]);
  const attributes = goodsDisplayDetails(item.categoryDetails, locale);
  return (
    <PublicPageLayout>
      <header className="space-y-6 border-b border-border pb-8">
        <Link href="/goods" className={buttonVariants({ variant: "ghost", className: "-ml-2 w-fit px-2" })}>
          <ArrowLeft aria-hidden="true" />
          {t("back")}
        </Link>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{t(item.offer.type === "SALE" ? "forSale" : "forRent")}</Badge>
            <Badge variant="outline">{t(`categories.${item.categoryDetails.category}`)}</Badge>
          </div>
          <h1 className="max-w-4xl text-4xl leading-tight font-medium tracking-tight wrap-anywhere sm:text-5xl lg:text-6xl">
            {item.title}
          </h1>
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="wrap-anywhere">
              {item.cityName}, {item.stateName}
            </span>
          </p>
        </div>
      </header>

      <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)] lg:gap-12">
        <aside aria-labelledby="goods-offer-title" className="min-w-0 lg:order-2 lg:sticky lg:top-6">
          <Card className="gap-0 rounded-2xl border border-border/70 py-0 shadow-none ring-0">
            <CardContent className="space-y-6 p-5 sm:p-6">
              <div className="space-y-2">
                <h2 id="goods-offer-title" className="text-sm font-medium text-muted-foreground">
                  {t(item.offer.type === "SALE" ? "askingPrice" : "rentalRate")}
                </h2>
                <p className="text-2xl font-semibold tracking-tight text-primary wrap-anywhere sm:text-3xl">
                  {formatInrAmount(
                    item.offer.type === "SALE" ? item.offer.askingPriceInr : item.offer.priceInr,
                    locale,
                  )}
                  {item.offer.type === "RENT" && (
                    <span className="text-base font-normal text-muted-foreground">
                      {" / "}
                      {t(`periods.${item.offer.period}`)}
                    </span>
                  )}
                </p>
                {item.offer.type === "RENT" && item.offer.depositInr !== undefined && (
                  <p className="text-sm text-muted-foreground wrap-anywhere">
                    {t("deposit")}: {formatInrAmount(item.offer.depositInr, locale)}
                  </p>
                )}
              </div>
              <div className="space-y-3 border-t border-border pt-5">
                <h3 className="font-medium">{t("locationAndSeller")}</h3>
                <p className="text-sm wrap-anywhere">
                  {item.seller.fullName} · {t(item.seller.role === "DEALER" ? "dealer" : "owner")}
                </p>
                <p className="text-sm text-muted-foreground wrap-anywhere">
                  {item.cityName}, {item.stateName}
                </p>
                <GoodsEnquiryDialog id={item.id} />
              </div>
            </CardContent>
          </Card>
        </aside>

        <div className="min-w-0 space-y-8 lg:order-1">
          {photos.items.length === 0 ? (
            <MarketplacePlaceholderImage kind="goods" className="aspect-16/10 rounded-2xl border border-border/70" />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {photos.items.map((photo, index) => (
                <div
                  key={photo.id}
                  className={`relative overflow-hidden rounded-xl bg-muted ${index === 0 ? "aspect-16/10 sm:col-span-2" : "aspect-4/3"}`}
                >
                  <Image
                    src={photo.url}
                    alt={`${item.title}, photo ${index + 1}`}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          )}
          <section aria-labelledby="goods-details-title" className="space-y-5">
            <h2 id="goods-details-title" className="text-xl font-semibold tracking-tight">
              {t("details")}
            </h2>
            <p className="text-sm leading-7 text-muted-foreground whitespace-pre-wrap wrap-anywhere">
              {item.description}
            </p>
            <dl className="grid gap-x-8 gap-y-5 rounded-xl border border-border bg-card p-5 text-sm sm:grid-cols-2 sm:p-6">
              <div className="min-w-0 space-y-1">
                <dt className="text-muted-foreground">{t("condition")}</dt>
                <dd className="font-medium wrap-anywhere">{item.condition}</dd>
              </div>
              {item.availability && (
                <div className="min-w-0 space-y-1">
                  <dt className="text-muted-foreground">{t("availability")}</dt>
                  <dd className="font-medium wrap-anywhere">{item.availability}</dd>
                </div>
              )}
            </dl>
          </section>
          {attributes.length > 0 && (
            <section aria-labelledby="goods-specifications-title" className="space-y-5 border-t border-border pt-7">
              <h2 id="goods-specifications-title" className="text-xl font-semibold tracking-tight">
                {t("categoryAttributes")}
              </h2>
              <dl className="grid gap-x-8 gap-y-5 text-sm sm:grid-cols-2">
                {attributes.map(({ name, value }) => (
                  <div key={name} className="min-w-0 space-y-1">
                    <dt className="text-muted-foreground">{fields(`fields.${name}`)}</dt>
                    <dd className="font-medium wrap-anywhere">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
    </PublicPageLayout>
  );
}
