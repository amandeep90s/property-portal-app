import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
      <header className="relative overflow-hidden rounded-3xl border border-border/70 bg-card px-6 py-8 shadow-sm sm:px-9 sm:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 size-56 rounded-full bg-muted/70 blur-3xl"
        />
        <div className="relative space-y-4">
          <p className="text-xs font-semibold tracking-[0.15em] text-muted-foreground uppercase">{t("eyebrow")}</p>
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
        </div>
      </header>
      <div className="grid items-start gap-7 lg:grid-cols-2">
        <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/70 bg-muted/20">
            <h2 className="text-lg font-semibold">{t("about")}</h2>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-7 whitespace-pre-wrap wrap-anywhere">{profile.bio || t("noBio")}</p>
          </CardContent>
        </Card>
        {(profile.businessName || profile.businessType) && (
          <Card className="overflow-hidden rounded-2xl border-border/70 shadow-sm">
            <CardHeader className="border-b border-border/70 bg-muted/20">
              <h2 className="text-lg font-semibold">{t("business")}</h2>
            </CardHeader>
            <CardContent>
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
            </CardContent>
          </Card>
        )}
      </div>
    </PublicPageLayout>
  );
}
