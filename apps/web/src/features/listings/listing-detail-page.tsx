import { ArrowLeft, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { ListingReviewForm } from "@/features/reviews/components/listing-review-form";
import { PublicReviewList } from "@/features/reviews/components/public-review-list";
import { CreateViewingRequestControl } from "@/features/viewing-requests";

import { ListingDuplicateReportDialog } from "./components/listing-duplicate-report-dialog";
import { ListingEnquiryDialog } from "./components/listing-enquiry-dialog";
import { ListingGallery } from "./components/listing-gallery";
import { PublicPageLayout } from "./components/public-page-layout";
import { PublicStructuredData } from "./components/public-structured-data";
import { formatListingPrice } from "./lib/format-price";
import { loadPublicListing } from "./lib/public-page-data";

export async function getListingMetadata(slug: string): Promise<Metadata> {
  const listing = await loadPublicListing(slug);
  const description = listing.description.slice(0, 160);
  return {
    title: listing.title,
    description,
    openGraph: { title: listing.title, description, type: "website" },
    twitter: { card: "summary", title: listing.title, description },
  };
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
    {
      label: t("furnishing"),
      value: listing.furnishing ? t(`furnishings.${listing.furnishing}`) : null,
    },
  ];
  const propertyDetails = listing.details;
  const formatAmount = (amount: string | null) =>
    amount === null ? null : formatListingPrice(amount, locale, listingsT("priceOnRequest"));
  const availabilityDate = propertyDetails?.availabilityDate
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
        new Date(`${propertyDetails.availabilityDate}T00:00:00.000Z`),
      )
    : null;
  const brokerage =
    propertyDetails?.brokerageDisclosure === "NONE"
      ? t("noBrokerage")
      : propertyDetails?.brokerageDisclosure === "NEGOTIABLE"
        ? t("negotiable")
        : propertyDetails?.brokerageDisclosure === "AMOUNT"
          ? formatAmount(propertyDetails.brokerageAmountInr)
          : null;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: listing.title,
    description: listing.description,
    datePublished: listing.publishedAt,
    about: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: listing.cityName,
        addressRegion: listing.stateName,
        addressCountry: listing.countryName,
      },
    },
  };
  const rentalDetails =
    listing.purpose === "SALE"
      ? []
      : [
          { label: t("availableFrom"), value: availabilityDate },
          { label: t("deposit"), value: formatAmount(propertyDetails?.depositAmountInr ?? null) },
          {
            label: t("maintenanceAmount"),
            value: formatAmount(propertyDetails?.maintenanceAmountInr ?? null),
          },
          {
            label: t("maintenance"),
            value:
              propertyDetails?.maintenanceIncluded === null || propertyDetails?.maintenanceIncluded === undefined
                ? null
                : t(propertyDetails.maintenanceIncluded ? "includedInRent" : "notIncludedInRent"),
          },
          { label: t("brokerage"), value: brokerage },
        ].filter(({ value }) => value !== null);
  const pgDetails =
    listing.purpose !== "PG"
      ? []
      : [
          {
            label: t("pgPriceBasis"),
            value: propertyDetails?.pgPriceBasis ? t(`pgPriceBases.${propertyDetails.pgPriceBasis}`) : null,
          },
          {
            label: t("sharingCapacity"),
            value:
              propertyDetails?.pgSharingCapacity !== null && propertyDetails?.pgSharingCapacity !== undefined
                ? new Intl.NumberFormat(locale).format(propertyDetails.pgSharingCapacity)
                : null,
          },
          {
            label: t("pgMeals"),
            value:
              propertyDetails?.pgMeals && propertyDetails.pgMeals !== "UNKNOWN"
                ? t(`pgMealOptions.${propertyDetails.pgMeals}`)
                : null,
          },
        ].filter(({ value }) => value !== null);

  return (
    <PublicPageLayout>
      <PublicStructuredData data={structuredData} />
      <header className="space-y-6 border-b border-border pb-8">
        <Link href="/listings" className={buttonVariants({ variant: "ghost", className: "-ml-2 w-fit px-2" })}>
          <ArrowLeft aria-hidden="true" />
          {t("browse")}
        </Link>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{listingsT(`purposes.${listing.purpose}`)}</Badge>
            <Badge variant="outline">{listing.propertyType}</Badge>
          </div>
          <h1 className="max-w-4xl text-4xl leading-tight font-medium tracking-tight wrap-anywhere sm:text-5xl lg:text-6xl">
            {listing.title}
          </h1>
          <p className="flex items-start gap-2 text-sm text-muted-foreground wrap-anywhere">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            {location}
          </p>
          <p className="text-sm text-muted-foreground">
            {t("published", {
              date: new Intl.DateTimeFormat(locale, {
                dateStyle: "medium",
                timeZone: "UTC",
              }).format(new Date(listing.publishedAt)),
            })}
          </p>
        </div>
      </header>

      <section
        aria-labelledby="listing-price-title"
        className="flex flex-col gap-5 rounded-2xl border border-border/70 bg-muted/20 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div className="space-y-2">
          <h2 id="listing-price-title" className="text-sm font-medium text-muted-foreground">
            {t("askingPrice")}
          </h2>
          <p className="text-2xl font-medium tracking-tight text-primary wrap-anywhere sm:text-3xl">
            {formatListingPrice(listing.price, locale, listingsT("priceOnRequest"))}
          </p>
          {listing.price !== null && (
            <p className="text-sm text-muted-foreground">{listingsT(`priceTypes.${listing.priceType}`)}</p>
          )}
          {listing.negotiable && <Badge variant="secondary">{t("negotiable")}</Badge>}
        </div>
        <div className="grid gap-3 sm:min-w-56">
          {listing.seller && <ListingEnquiryDialog slug={listing.slug} />}
          <CreateViewingRequestControl listingId={listing.id} />
        </div>
      </section>

      <div className="grid min-w-0 items-start gap-7 lg:grid-cols-[minmax(0,1.8fr)_minmax(18rem,0.8fr)]">
        <div className="flex min-w-0 flex-col gap-7">
          <ListingGallery slug={listing.slug} title={listing.title} />
          <section aria-labelledby="listing-overview-title" className="border-y border-border py-6">
            <h2 id="listing-overview-title" className="mb-5 text-xl font-medium">
              {t("overview")}
            </h2>
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {details.map(({ label, value }) => (
                <div key={label} className="space-y-1">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-sm font-medium wrap-anywhere">{value ?? t("notProvided")}</dd>
                </div>
              ))}
            </dl>
          </section>
          {rentalDetails.length > 0 && (
            <section aria-labelledby="listing-rental-details-title" className="space-y-4">
              <h2 id="listing-rental-details-title" className="text-xl font-medium">
                {t("rentalDetails")}
              </h2>
              <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {rentalDetails.map(({ label, value }) => (
                  <div key={label} className="space-y-1">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="text-sm font-medium wrap-anywhere">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {pgDetails.length > 0 && (
            <section aria-labelledby="listing-pg-details-title" className="space-y-4 border-t border-border pt-5">
              <h2 id="listing-pg-details-title" className="text-xl font-medium">
                {t("pgDetails")}
              </h2>
              <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {pgDetails.map(({ label, value }) => (
                  <div key={label} className="space-y-1">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="text-sm font-medium wrap-anywhere">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <section aria-labelledby="listing-description-title" className="space-y-4">
            <h2 id="listing-description-title" className="text-xl font-medium">
              {t("description")}
            </h2>
            <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere">
              {listing.description || t("notProvided")}
            </p>
          </section>
          <PublicReviewList target={{ type: "listing", listingId: listing.id }} />
          <ListingReviewForm listingId={listing.id} />
        </div>
        <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-24">
          <Card className="overflow-hidden rounded-2xl border border-border/70 shadow-none ring-0">
            <CardHeader className="border-b border-border bg-muted/20">
              <h2 className="text-lg font-medium">{t("seller")}</h2>
              <CardDescription>{t("contactPrivacy")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {listing.seller ? (
                <>
                  <p className="font-medium wrap-anywhere">{listing.seller.fullName}</p>
                  <Link
                    href={`/dealers/${encodeURIComponent(listing.seller.username)}`}
                    className={buttonVariants({ variant: "secondary", className: "w-full" })}
                  >
                    {t("viewSeller")}
                  </Link>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">{t("sellerUnavailable")}</p>
              )}
              <Link href="/viewing-requests" className={buttonVariants({ variant: "secondary", className: "w-full" })}>
                {t("myViewingRequests")}
              </Link>
              <p className="text-sm leading-6 text-muted-foreground">{t("trustNotice")}</p>
            </CardContent>
          </Card>
          <ListingDuplicateReportDialog key={listing.id} listingId={listing.id} />
        </aside>
      </div>
    </PublicPageLayout>
  );
}
