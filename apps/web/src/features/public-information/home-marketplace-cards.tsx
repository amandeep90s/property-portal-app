"use client";

import { ArrowUpRight, MapPin } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

import type { GoodsPublicResponse, PublicListingSummary } from "@repo/contracts";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ListingCard } from "@/features/listings/components/listing-card";
import { formatInrAmount } from "@/lib/format-inr";

const cardClassName =
  "h-full gap-0 border border-border/70 py-0 shadow-none ring-0 transition-colors hover:border-primary/40";
const linkClassName =
  "group flex h-full flex-col focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

export function HomePropertyCard({ listing }: { listing: PublicListingSummary }) {
  return <ListingCard listing={listing} headingLevel="h3" />;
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
          <p className="border-t border-border pt-3 text-sm text-muted-foreground wrap-anywhere">
            {t("condition")}: {item.condition}
          </p>
        </div>
      </Link>
    </Card>
  );
}
