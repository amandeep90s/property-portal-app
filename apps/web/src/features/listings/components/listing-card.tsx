"use client";

import type { ReactNode } from "react";
import type { PublicListingSummary } from "@repo/contracts";
import { MapPin } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatListingPrice } from "../lib/format-price";

export function ListingCard({
  listing,
  actions,
  headingLevel,
}: {
  listing: PublicListingSummary;
  actions: ReactNode;
  headingLevel: "h2" | "h3";
}) {
  const t = useTranslations("Listings");
  const locale = useLocale();
  const Heading = headingLevel;

  return (
    <Card className="group gap-0 rounded-xl border-border/70 bg-card py-0 shadow-sm shadow-foreground/[0.025] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md hover:shadow-foreground/[0.04]">
      <CardContent className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-stretch sm:justify-between">
          <div className="min-w-0 flex-1 space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="rounded-md px-2.5">
                {t(`purposes.${listing.purpose}`)}
              </Badge>
              <span className="text-sm font-medium text-muted-foreground">{listing.propertyType}</span>
            </div>
            <Heading className="max-w-3xl text-lg leading-snug font-semibold tracking-tight sm:text-xl">
              <Link
                href={`/listings/${encodeURIComponent(listing.slug)}`}
                className="rounded-sm decoration-primary/50 underline-offset-4 group-hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                {listing.title}
              </Link>
            </Heading>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0 text-primary/80" aria-hidden="true" />
              <span>{[listing.locality, listing.cityName].filter(Boolean).join(", ")}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4 sm:min-w-52 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <p className="text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
              {formatListingPrice(listing.price, locale, t("priceOnRequest"))}
            </p>
            <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground sm:justify-end">
              {listing.areaValue && listing.areaUnit && (
                <Badge variant="outline" className="bg-background/70">
                  {listing.areaValue} {t(`areaUnits.${listing.areaUnit}`)}
                </Badge>
              )}
              {listing.bedrooms !== null && (
                <Badge variant="outline" className="bg-background/70">
                  {t("bedrooms", { count: listing.bedrooms })}
                </Badge>
              )}
              {listing.bathrooms !== null && (
                <Badge variant="outline" className="bg-background/70">
                  {t("bathrooms", { count: listing.bathrooms })}
                </Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-border/80 pt-3 sm:justify-end">{actions}</div>
      </CardContent>
    </Card>
  );
}
