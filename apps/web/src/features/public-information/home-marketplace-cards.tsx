"use client";

import type { GoodsPublicResponse, PublicListingSummary } from "@repo/contracts";
import { ArrowUpRight, Bath, BedDouble, MapPin, Ruler } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatListingPrice } from "@/features/listings/lib/format-price";
import { ListingPreviewImage } from "@/features/listings/components/listing-preview-image";
import { formatInrAmount } from "@/lib/format-inr";

const cardClassName = "h-full gap-0 border border-border py-0 shadow-none transition-colors hover:border-primary/40";
const linkClassName =
  "group flex h-full flex-col focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

export function HomePropertyCard({ listing }: { listing: PublicListingSummary }) {
  const t = useTranslations("Listings");
  const locale = useLocale();
  return (
    <Card className={cardClassName}>
      <Link
        href={`/listings/${encodeURIComponent(listing.slug)}`}
        className={linkClassName}
        aria-labelledby={`home-property-${listing.id}`}
      >
        <ListingPreviewImage slug={listing.slug} title={listing.title} className="aspect-[16/11]" />
        <div className="flex flex-1 flex-col gap-4 p-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="h-auto whitespace-normal py-1">{t(`purposes.${listing.purpose}`)}</Badge>
              <p className="text-xs font-medium text-muted-foreground">{listing.propertyType}</p>
            </div>
            <h3
              id={`home-property-${listing.id}`}
              className="text-xl leading-7 font-semibold tracking-tight wrap-anywhere group-hover:text-primary"
            >
              {listing.title}
            </h3>
            <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span className="wrap-anywhere">{[listing.locality, listing.cityName].filter(Boolean).join(", ")}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
            {listing.bedrooms !== null && (
              <span className="inline-flex items-center gap-1.5">
                <BedDouble className="size-4" aria-hidden="true" />
                {t("bedrooms", { count: listing.bedrooms })}
              </span>
            )}
            {listing.bathrooms !== null && (
              <span className="inline-flex items-center gap-1.5">
                <Bath className="size-4" aria-hidden="true" />
                {t("bathrooms", { count: listing.bathrooms })}
              </span>
            )}
            {listing.areaValue !== null && listing.areaUnit && (
              <span className="inline-flex items-center gap-1.5">
                <Ruler className="size-4" aria-hidden="true" />
                {listing.areaValue} {t(`areaUnits.${listing.areaUnit}`)}
              </span>
            )}
          </div>
          <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-4">
            <div className="min-w-0 space-y-1">
              <p className="text-xl font-semibold tracking-tight tabular-nums wrap-anywhere">
                {formatListingPrice(listing.price, locale, t("priceOnRequest"))}
              </p>
              {listing.price !== null && (
                <p className="text-xs text-muted-foreground">{t(`priceTypes.${listing.priceType}`)}</p>
              )}
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-primary">
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </span>
          </div>
        </div>
      </Link>
    </Card>
  );
}

export function HomeGoodsCard({ item }: { item: GoodsPublicResponse }) {
  const t = useTranslations("GoodsPublic");
  const locale = useLocale();
  return (
    <Card className={cardClassName}>
      <Link href={`/goods/${item.id}`} className={linkClassName} aria-labelledby={`home-goods-${item.id}`}>
        <div className="relative">
          <MarketplacePlaceholderImage kind="goods" className="aspect-[16/11]" />
          <Badge className="absolute left-3 top-3 h-auto max-w-[calc(100%-1.5rem)] whitespace-normal py-1">
            {t(item.offer.type === "SALE" ? "forSale" : "forRent")}
          </Badge>
        </div>
        <div className="flex flex-1 flex-col gap-4 p-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              {t(`categories.${item.categoryDetails.category}`)}
            </p>
            <h3
              id={`home-goods-${item.id}`}
              className="text-xl leading-7 font-semibold tracking-tight wrap-anywhere group-hover:text-primary"
            >
              {item.title}
            </h3>
            <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span className="wrap-anywhere">
                {item.cityName}, {item.stateName}
              </span>
            </p>
            <p className="text-sm text-muted-foreground wrap-anywhere">
              {t("condition")}: {item.condition}
            </p>
          </div>
          <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-4">
            <div className="min-w-0 space-y-1">
              <p className="text-xs text-muted-foreground">
                {t(item.offer.type === "SALE" ? "askingPrice" : "rentalRate")}
              </p>
              <p className="text-xl font-semibold tracking-tight tabular-nums wrap-anywhere">
                {formatInrAmount(item.offer.type === "SALE" ? item.offer.askingPriceInr : item.offer.priceInr, locale)}
                {item.offer.type === "RENT" && (
                  <span className="text-xs font-normal text-muted-foreground">
                    {" "}
                    / {t(`periods.${item.offer.period}`)}
                  </span>
                )}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-primary">
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </span>
          </div>
        </div>
      </Link>
    </Card>
  );
}
