import type { Metadata } from "next";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{listingsT(`purposes.${listing.purpose}`)}</Badge>
          <Badge variant="outline">{listing.propertyType}</Badge>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">{listing.title}</h1>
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

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <ListingGallery slug={listing.slug} title={listing.title} />
          <Card>
            <CardHeader>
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
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">{t("description")}</h2>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere">
                {listing.description || t("notProvided")}
              </p>
            </CardContent>
          </Card>
        </div>
        <aside className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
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
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">{t("seller")}</h2>
              <CardDescription>{t("contactPrivacy")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {listing.seller ? (
                <>
                  <p className="font-medium wrap-anywhere">{listing.seller.fullName}</p>
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={`/sellers/${encodeURIComponent(listing.seller.username)}`} />}
                  >
                    {t("viewSeller")}
                  </Button>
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
