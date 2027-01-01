import { ArrowLeft, ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import { House } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { PublicReviewList } from "@/features/reviews/components/public-review-list";
import { UserReviewForm } from "@/features/reviews/components/user-review-form";

import { ListingCard } from "./components/listing-card";
import { PublicPageLayout } from "./components/public-page-layout";
import { PublicProfilePhoto } from "./components/public-profile-photo";
import { PublicStructuredData } from "./components/public-structured-data";
import { SellerBio } from "./components/seller-bio";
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
  const [profile, listings, t] = await Promise.all([
    loadPublicSellerProfile(username),
    loadPublicSellerListings(username, listingsPage),
    getTranslations("SellerProfile"),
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

      <header className="rounded-3xl border border-primary/15 bg-linear-to-br from-primary/10 via-card to-card p-5 shadow-sm sm:p-8 lg:p-10">
        <div className="grid gap-7 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <div
            role="img"
            aria-label={
              profile.fullyVerified
                ? t("verifiedProfileAvatar", { name: profile.businessName || profile.fullName })
                : t("profileAvatar", { name: profile.businessName || profile.fullName })
            }
            className="relative aspect-4/5 w-full max-w-80 self-start justify-self-center rounded-2xl border border-primary/15 bg-muted font-heading text-5xl font-medium tracking-tight text-primary sm:text-6xl md:max-w-none"
          >
            <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-2xl">
              <PublicProfilePhoto url={profile.avatarUrl}>
                <span aria-hidden="true">
                  {profile.fullName
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part.charAt(0))
                    .join("")
                    .toLocaleUpperCase() || "G"}
                </span>
              </PublicProfilePhoto>
            </div>
          </div>
          <div className="min-w-0 space-y-6">
            <div className="space-y-3">
              <p className="editorial-kicker text-primary">{t("eyebrow")}</p>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1.5">
                  <h1 className="min-w-0 font-heading text-4xl leading-[1.08] font-medium tracking-tight wrap-anywhere sm:text-5xl lg:text-6xl">
                    {profile.businessName || profile.fullName}
                  </h1>
                  {profile.fullyVerified && (
                    <span className="flex size-8 items-center justify-center rounded-full border-2 border-card bg-verified text-white shadow-sm">
                      <BadgeCheck aria-hidden="true" className="size-5" strokeWidth={2.5} />
                    </span>
                  )}
                </div>

                {listings.totalCount > 0 && (
                  <Link
                    href="#seller-listings"
                    className={buttonVariants({ variant: "outline", className: "shrink-0" })}
                  >
                    {t("browseSellerListings", { count: listings.totalCount })}
                  </Link>
                )}
              </div>
              <div className="space-y-1 text-muted-foreground">
                {profile.businessName && <p className="text-base">{profile.fullName}</p>}
                <p className="text-sm wrap-anywhere">@{profile.username}</p>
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
            </div>
            <div className="grid gap-5 border-t border-border pt-5 lg:grid-cols-2">
              <section className="min-w-0 space-y-2">
                <h2 className="font-heading text-xl font-medium">{t("about")}</h2>
                {profile.bio ? (
                  <SellerBio key={profile.bio} bio={profile.bio} />
                ) : (
                  <p className="text-sm leading-6 text-muted-foreground">{t("noBio")}</p>
                )}
              </section>
              {(profile.businessName || profile.businessType) && (
                <section className="min-w-0 space-y-3">
                  <h2 className="font-heading text-xl font-medium">{t("business")}</h2>
                  <dl className="space-y-2 text-sm">
                    {profile.businessName && (
                      <div>
                        <dt className="text-muted-foreground">{t("businessName")}</dt>
                        <dd className="font-medium wrap-anywhere">{profile.businessName}</dd>
                      </div>
                    )}
                    {profile.businessType && (
                      <div>
                        <dt className="text-muted-foreground">{t("businessType")}</dt>
                        <dd className="font-medium wrap-anywhere">
                          {profile.businessType.includes("_")
                            ? profile.businessType
                                .split("_")
                                .map((part) => part.charAt(0) + part.slice(1).toLocaleLowerCase())
                                .join(" ")
                            : profile.businessType}
                        </dd>
                      </div>
                    )}
                  </dl>
                </section>
              )}
            </div>
            <p className="text-xs leading-5 text-muted-foreground">{t("capabilityNotice")}</p>
          </div>
        </div>
      </header>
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
            {listingsPage > 1 ? (
              <Link
                href={`/dealers/${encodeURIComponent(profile.username)}?listingsPage=${listingsPage - 1}`}
                className={buttonVariants({ variant: "outline" })}
              >
                <ArrowLeft aria-hidden="true" />
                {t("previousListingsPage")}
              </Link>
            ) : (
              <Button type="button" variant="outline" disabled>
                <ArrowLeft aria-hidden="true" />
                {t("previousListingsPage")}
              </Button>
            )}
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
