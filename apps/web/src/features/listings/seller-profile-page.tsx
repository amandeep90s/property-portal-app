import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getPublicSellerAvatar } from "./lib/server-listing-api";
import { ArrowLeft, ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PublicPageLayout } from "./components/public-page-layout";
import { PublicStructuredData } from "./components/public-structured-data";
import { PublicReviewList } from "@/features/reviews/components/public-review-list";
import { UserReviewForm } from "@/features/reviews/components/user-review-form";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { House } from "lucide-react";
import { ListingCard } from "./components/listing-card";
import { loadPublicSellerListings, loadPublicSellerProfile } from "./lib/public-page-data";

export async function getSellerMetadata(username: string): Promise<Metadata> {
  const [profile, t] = await Promise.all([loadPublicSellerProfile(username), getTranslations("SellerProfile")]);
  const title = t("pageTitle", { name: profile.businessName || profile.fullName });
  const description = profile.bio?.slice(0, 160);
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary", title, description },
  };
}

export async function SellerProfilePage({ username, listingsPage = 1 }: { username: string; listingsPage?: number }) {
  const [profile, listings, t, listingT, avatar] = await Promise.all([
    loadPublicSellerProfile(username),
    loadPublicSellerListings(username, listingsPage),
    getTranslations("SellerProfile"),
    getTranslations("ListingDetail"),
    getPublicSellerAvatar(username).catch(() => ({ url: null })),
  ]);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: profile.fullName,
      identifier: profile.username,
      ...(profile.bio ? { description: profile.bio } : {}),
    },
  };

  return (
    <PublicPageLayout>
      <PublicStructuredData data={structuredData} />
      <Link href="/listings" className={buttonVariants({ variant: "ghost", className: "-ml-2 w-fit px-2" })}>
        <ArrowLeft aria-hidden="true" />
        {listingT("browse")}
      </Link>
      <header className="relative isolate overflow-hidden rounded-3xl border border-brand/15 bg-linear-to-br from-brand/10 via-card to-card px-6 py-8 shadow-sm sm:px-10 sm:py-10 lg:px-14 lg:py-12">
        <div aria-hidden="true" className="absolute -top-16 -right-20 size-64 rounded-full border border-brand/10" />
        <div aria-hidden="true" className="absolute -top-8 -right-12 size-48 rounded-full border border-brand/10" />
        <div className="relative grid gap-6 sm:grid-cols-[7rem_minmax(0,1fr)] sm:items-start sm:gap-8">
          <div
            role="img"
            aria-label={
              profile.fullyVerified
                ? t("verifiedProfileAvatar", { name: profile.businessName || profile.fullName })
                : t("profileAvatar", { name: profile.businessName || profile.fullName })
            }
            className="relative flex size-24 items-center justify-center rounded-2xl border border-brand/15 bg-card/70 font-heading text-3xl font-medium tracking-tight text-brand sm:size-28 sm:text-4xl"
          >
            {avatar.url ? (
              <div className="absolute inset-0 overflow-hidden rounded-2xl">
                <Image src={avatar.url} alt="" fill unoptimized referrerPolicy="no-referrer" className="object-cover" />
              </div>
            ) : (
              <span aria-hidden="true">
                {profile.fullName
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part.charAt(0))
                  .join("")
                  .toLocaleUpperCase() || "G"}
              </span>
            )}
            {profile.fullyVerified && (
              <span className="absolute -right-2 -bottom-2 flex size-7 items-center justify-center rounded-full border-2 border-card bg-verified text-white shadow-sm">
                <BadgeCheck aria-hidden="true" className="size-5" strokeWidth={2.5} />
              </span>
            )}
          </div>
          <div className="min-w-0 space-y-4">
            <p className="editorial-kicker text-brand">{t("eyebrow")}</p>
            <div className="space-y-2">
              <h1 className="font-heading text-4xl leading-[1.08] font-medium tracking-tight wrap-anywhere sm:text-5xl lg:text-6xl">
                {profile.businessName || profile.fullName}
              </h1>
              {profile.businessName && <p className="text-base text-muted-foreground">{profile.fullName}</p>}
              <p className="text-sm text-muted-foreground wrap-anywhere">@{profile.username}</p>
            </div>
            <p className="flex items-start gap-2 text-sm text-muted-foreground wrap-anywhere">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {[profile.location.cityName, profile.location.stateName, profile.location.countryName].join(", ")}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {profile.capabilities.map((capability) => (
                <Badge key={capability} variant="secondary">
                  {t(`capabilities.${capability}`)}
                </Badge>
              ))}
            </div>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("capabilityNotice")}</p>
            {listings.totalCount > 0 && (
              <Link href="#seller-listings" className={buttonVariants({ variant: "outline", className: "mt-1" })}>
                {t("browseSellerListings", { count: listings.totalCount })}
              </Link>
            )}
          </div>
        </div>
      </header>
      <div
        className={`grid items-start gap-7 ${profile.businessName || profile.businessType ? "lg:grid-cols-2" : "grid-cols-1"}`}
      >
        <section className="space-y-3 border-t border-border pt-5">
          <p className="editorial-kicker text-muted-foreground">{t("profileDetails")}</p>
          <h2 className="font-heading text-2xl font-medium tracking-tight">{t("about")}</h2>
          <p className="max-w-3xl text-sm leading-7 whitespace-pre-wrap text-muted-foreground wrap-anywhere">
            {profile.bio || t("noBio")}
          </p>
        </section>
        {(profile.businessName || profile.businessType) && (
          <section className="space-y-4 border-t border-border pt-5">
            <h2 className="text-xl font-medium">{t("business")}</h2>
            <dl className="space-y-4">
              {profile.businessName && (
                <div className="space-y-1">
                  <dt className="text-sm text-muted-foreground">{t("businessName")}</dt>
                  <dd className="text-sm font-medium wrap-anywhere">{profile.businessName}</dd>
                </div>
              )}
              {profile.businessType && (
                <div className="space-y-1">
                  <dt className="text-sm text-muted-foreground">{t("businessType")}</dt>
                  <dd className="text-sm font-medium wrap-anywhere">{profile.businessType}</dd>
                </div>
              )}
            </dl>
          </section>
        )}
      </div>
      <section
        id="seller-listings"
        aria-labelledby="seller-listings-heading"
        className="scroll-mt-24 space-y-6 border-t border-border pt-7"
      >
        <div className="space-y-1">
          <h2 id="seller-listings-heading" className="text-2xl font-medium tracking-tight sm:text-3xl">
            {t("listingsHeading", { name: profile.businessName || profile.fullName })}
          </h2>
          <p className="text-sm text-muted-foreground">{t("listingsCount", { count: listings.totalCount })}</p>
        </div>
        {listings.items.length === 0 ? (
          <div className="border-b border-border py-8">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <House aria-hidden="true" />
                </EmptyMedia>
                <EmptyDescription>
                  {t(listings.totalCount === 0 ? "listingsEmpty" : "listingsEmptyPage")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {listings.items.map((listing) => (
              <ListingCard key={listing.id} listing={listing} headingLevel="h3" />
            ))}
          </div>
        )}
        {(listingsPage > 1 || listings.hasMore) && (
          <nav
            aria-label={t("listingsPagination")}
            className="flex items-center justify-between gap-3 border-t border-border/70 pt-5"
          >
            {listingsPage > 1 && (
              <Link
                href={`/dealers/${encodeURIComponent(profile.username)}?listingsPage=${listingsPage - 1}`}
                className={buttonVariants({ variant: "outline" })}
              >
                <ArrowLeft aria-hidden="true" />
                {t("previousListingsPage")}
              </Link>
            )}
            {listingsPage === 1 && <span aria-hidden="true" />}
            {listings.hasMore && (
              <Link
                href={`/dealers/${encodeURIComponent(profile.username)}?listingsPage=${listingsPage + 1}`}
                className={buttonVariants({ variant: "outline" })}
              >
                {t("nextListingsPage")}
                <ArrowRight aria-hidden="true" />
              </Link>
            )}
          </nav>
        )}
      </section>
      <PublicReviewList target={{ type: "profile", username: profile.username }} />
      <UserReviewForm username={profile.username} />
    </PublicPageLayout>
  );
}
