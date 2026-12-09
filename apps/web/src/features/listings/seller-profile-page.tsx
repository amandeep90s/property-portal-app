import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { PublicPageLayout } from "./components/public-page-layout";
import { loadPublicSellerProfile } from "./lib/public-page-data";

export async function getSellerMetadata(username: string): Promise<Metadata> {
  const [profile, t] = await Promise.all([loadPublicSellerProfile(username), getTranslations("SellerProfile")]);
  return { title: t("pageTitle", { name: profile.fullName }), description: profile.bio?.slice(0, 160) };
}

export async function SellerProfilePage({ username }: { username: string }) {
  const [profile, t] = await Promise.all([loadPublicSellerProfile(username), getTranslations("SellerProfile")]);

  return (
    <PublicPageLayout>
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
    </PublicPageLayout>
  );
}
