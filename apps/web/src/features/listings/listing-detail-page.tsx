import type { Metadata } from "next";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { PublicPageLayout } from "./components/public-page-layout";
import { ListingGallery } from "./components/listing-gallery";
import { formatListingPrice } from "./lib/format-price";
import { loadPublicListing } from "./lib/public-page-data";

export async function getListingMetadata(slug: string): Promise<Metadata> {
  const listing = await loadPublicListing(slug);
  return { title: listing.title, description: listing.description.slice(0, 160) };
}

export async function ListingDetailPage({ slug }: { slug: string }) {
  const [listing, t, listingsT, locale] = await Promise.all([
    loadPublicListing(slug),
    getTranslations("ListingDetail"),
    getTranslations("Listings"),
    getLocale(),
  ]);
  const location = [listing.locality, listing.cityName, listing.stateName].filter(Boolean).join(", ");
  const details = [
    { label: t("propertyType"), value: listing.propertyType },
    { label: t("purpose"), value: listingsT(`purposes.${listing.purpose}`) },
    {
      label: t("area"),
      value:
        listing.areaValue !== null && listing.areaUnit !== null
          ? `${listing.areaValue} ${listingsT(`areaUnits.${listing.areaUnit}`)}`
          : null,
    },
    { label: t("areaBasis"), value: t(`areaBases.${listing.areaBasis}`) },
    { label: t("bedrooms"), value: listing.bedrooms?.toLocaleString(locale) ?? null },
    { label: t("bathrooms"), value: listing.bathrooms?.toLocaleString(locale) ?? null },
    { label: t("furnishing"), value: listing.furnishing ? t(`furnishings.${listing.furnishing}`) : null },
  ];

  return (
    <PublicPageLayout>
      <header className="space-y-4 rounded-3xl border border-border/70 bg-card px-6 py-7 shadow-sm sm:px-9 sm:py-9">
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{listingsT(`purposes.${listing.purpose}`)}</Badge>
          <Badge variant="outline">{listing.propertyType}</Badge>
        </div>
        <h1 className="max-w-4xl text-3xl font-semibold tracking-tight wrap-anywhere sm:text-4xl">{listing.title}</h1>
        <p className="flex items-start gap-2 text-sm text-muted-foreground wrap-anywhere">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          {location}
        </p>
        <p className="text-sm text-muted-foreground">
          {t("published", {
            date: new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
              new Date(listing.publishedAt),
            ),
          })}
        </p>
      </header>

      <div className="grid min-w-0 items-start gap-7 lg:grid-cols-[minmax(0,1.8fr)_minmax(18rem,0.8fr)]">
        <div className="flex min-w-0 flex-col gap-7">
          <ListingGallery slug={listing.slug} title={listing.title} />
          <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
            <CardHeader className="border-b border-border/70 bg-muted/20">
              <h2 className="text-lg font-semibold">{t("overview")}</h2>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2">
                {details.map(({ label, value }) => (
                  <div key={label} className="space-y-1">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="text-sm font-medium wrap-anywhere">{value ?? t("notProvided")}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
          <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
            <CardHeader className="border-b border-border/70 bg-muted/20">
              <h2 className="text-lg font-semibold">{t("description")}</h2>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere">
                {listing.description || t("notProvided")}
              </p>
            </CardContent>
          </Card>
        </div>
        <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-24">
          <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
            <CardHeader className="border-b border-border/70 bg-muted/20">
              <h2 className="text-lg font-semibold">{t("askingPrice")}</h2>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-2xl font-semibold tracking-tight wrap-anywhere">
                {formatListingPrice(listing.price, locale, listingsT("priceOnRequest"))}
              </p>
              {listing.price !== null && (
                <p className="text-sm text-muted-foreground">{listingsT(`priceTypes.${listing.priceType}`)}</p>
              )}
              {listing.negotiable && <Badge variant="secondary">{t("negotiable")}</Badge>}
            </CardContent>
          </Card>
          <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
            <CardHeader className="border-b border-border/70 bg-muted/20">
              <h2 className="text-lg font-semibold">{t("seller")}</h2>
              <CardDescription>{t("contactPrivacy")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {listing.seller ? (
                <>
                  <p className="font-medium wrap-anywhere">{listing.seller.fullName}</p>
                  <Link
                    href={`/sellers/${encodeURIComponent(listing.seller.username)}`}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    {t("viewSeller")}
                  </Link>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">{t("sellerUnavailable")}</p>
              )}
              <p className="text-sm leading-6 text-muted-foreground">{t("trustNotice")}</p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </PublicPageLayout>
  );
}
