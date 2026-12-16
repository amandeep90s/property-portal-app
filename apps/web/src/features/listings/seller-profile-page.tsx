import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PublicPageLayout } from "./components/public-page-layout";
import { PublicStructuredData } from "./components/public-structured-data";
import { PublicReviewList } from "@/features/reviews/components/public-review-list";
import { UserReviewForm } from "@/features/reviews/components/user-review-form";
import { loadPublicSellerProfile } from "./lib/public-page-data";

export async function getSellerMetadata(username: string): Promise<Metadata> {
  const [profile, t] = await Promise.all([loadPublicSellerProfile(username), getTranslations("SellerProfile")]);
  const title = t("pageTitle", { name: profile.fullName });
  const description = profile.bio?.slice(0, 160);
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary", title, description },
  };
}

export async function SellerProfilePage({ username }: { username: string }) {
  const [profile, t, listingT] = await Promise.all([
    loadPublicSellerProfile(username),
    getTranslations("SellerProfile"),
    getTranslations("ListingDetail"),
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
      <header className="space-y-4 rounded-xl border border-border bg-card px-5 py-6 sm:px-8 sm:py-8">
        <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">{t("eyebrow")}</p>
        <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere sm:text-4xl">{profile.fullName}</h1>
        <p className="text-sm text-muted-foreground wrap-anywhere">@{profile.username}</p>
        <p className="flex items-start gap-2 text-sm text-muted-foreground wrap-anywhere">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          {[profile.location.cityName, profile.location.stateName, profile.location.countryName].join(", ")}
        </p>
        <div className="flex flex-wrap gap-2">
          {profile.capabilities.map((capability) => (
            <Badge key={capability} variant="secondary">
              {t(`capabilities.${capability}`)}
            </Badge>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{t("capabilityNotice")}</p>
      </header>
      <div className="grid items-start gap-7 lg:grid-cols-2">
        <section className="space-y-4 border-t border-border pt-5">
          <h2 className="text-lg font-semibold">{t("about")}</h2>
          <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere">{profile.bio || t("noBio")}</p>
        </section>
        {(profile.businessName || profile.businessType) && (
          <section className="space-y-4 border-t border-border pt-5">
            <h2 className="text-lg font-semibold">{t("business")}</h2>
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
      <PublicReviewList target={{ type: "profile", username: profile.username }} />
      <UserReviewForm username={profile.username} />
    </PublicPageLayout>
  );
}
