"use client";

import { ArrowUpRight, Bath, BedDouble, MapPin, Ruler } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useId } from "react";

import type { PublicListingSummary } from "@repo/contracts";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

import { formatListingPrice } from "../lib/format-price";
import { ListingPreviewImage } from "./listing-preview-image";

export function ListingCard({
  listing,
  actions,
  headingLevel,
}: {
  listing: PublicListingSummary;
  actions?: ReactNode;
  headingLevel: "h2" | "h3";
}) {
  const t = useTranslations("Listings");
  const locale = useLocale();
  const Heading = headingLevel;
  const titleId = useId();

  return (
    <Card className="h-full gap-0 rounded-2xl border border-border/70 py-0 shadow-none ring-0 transition-colors hover:border-primary/40">
      <Link
        href={`/listings/${encodeURIComponent(listing.slug)}`}
        className="group flex flex-1 flex-col focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        aria-labelledby={titleId}
      >
        <ListingPreviewImage slug={listing.slug} title={listing.title} className="aspect-[16/11]" />
        <div className="flex flex-1 flex-col gap-4 p-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="h-auto whitespace-normal py-1">{t(`purposes.${listing.purpose}`)}</Badge>
              <p className="text-xs font-medium text-muted-foreground">{listing.propertyType}</p>
            </div>
            <Heading
              id={titleId}
              className="text-xl leading-7 font-semibold tracking-tight wrap-anywhere group-hover:text-primary"
            >
              {listing.title}
            </Heading>
            <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span className="wrap-anywhere">{[listing.locality, listing.cityName].filter(Boolean).join(", ")}</span>
            </p>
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
        </div>
      </Link>
      {actions && <div className="flex flex-wrap items-center gap-2 border-t border-border px-5 py-4">{actions}</div>}
    </Card>
  );
}
