"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { PublicListingSummary } from "@repo/contracts";

export function ListingSummaryCard({ listing, children }: { listing: PublicListingSummary; children?: ReactNode }) {
  const t = useTranslations("Listings");
  const locale = useLocale();
  const place = [listing.locality, listing.cityName].filter(Boolean).join(", ");
  const area =
    listing.areaValue && listing.areaUnit ? `${listing.areaValue} ${t(`areaUnits.${listing.areaUnit}`)}` : null;
  const price =
    listing.price === null
      ? t("priceOnRequest")
      : new Intl.NumberFormat(locale, {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0,
        }).format(BigInt(listing.price));

  return (
    <article className="flex flex-col justify-between gap-5 rounded-xl border bg-card p-5 shadow-sm sm:flex-row sm:items-center">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {listing.propertyType} · {t(`purposes.${listing.purpose}`)}
        </p>
        <h2 className="mt-2 text-lg font-semibold leading-snug">{listing.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{place}</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {area && <span>{area}</span>}
          {listing.bedrooms !== null && <span>{t("bedrooms", { count: listing.bedrooms })}</span>}
          {listing.bathrooms !== null && <span>{t("bathrooms", { count: listing.bathrooms })}</span>}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
        <p className="font-semibold">{price}</p>
        <p className="text-xs text-muted-foreground">{t(`priceTypes.${listing.priceType}`)}</p>
        {children}
      </div>
    </article>
  );
}
