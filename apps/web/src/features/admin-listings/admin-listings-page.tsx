import { adminListingIdSchema, type AdminAccessResponse } from "@repo/contracts";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";
import { AdminListingReview } from "./components/admin-listing-review";
import { AdminListingsWorkspace } from "./components/admin-listings-workspace";

type AdminGrant = AdminAccessResponse["grants"][number];
type ListingModerationGrant = AdminGrant & { permission: "LISTING_MODERATION" };

async function getListingModerationAccess() {
  const [access, adminAuthT] = await Promise.all([getCurrentAdminAccess(), getTranslations("AdminAuth")]);
  const grants = access.grants.filter(
    (grant): grant is ListingModerationGrant => grant.permission === "LISTING_MODERATION",
  );
  const scopes = grants.map((grant) =>
    grant.scopeType === "GLOBAL"
      ? adminAuthT("globalScope")
      : adminAuthT("cityScope", {
          city: grant.cityName,
          state: grant.stateCode,
          country: grant.countryCode,
        }),
  );

  return { grants, scopes };
}

async function AccessDenied() {
  const t = await getTranslations("AdminListings");

  return (
    <Card className="max-w-2xl shadow-none" role="alert">
      <CardHeader>
        <CardTitle>{t("accessDeniedTitle")}</CardTitle>
        <CardDescription>{t("accessDeniedDescription")}</CardDescription>
        <Alert>
          <AlertDescription>{t("authorizationNote")}</AlertDescription>
        </Alert>
      </CardHeader>
    </Card>
  );
}

export async function AdminListingsPage() {
  const { grants, scopes } = await getListingModerationAccess();
  const t = await getTranslations("AdminListings");

  if (grants.length === 0) {
    return (
      <section className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6">
        <AccessDenied />
      </section>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">{t("eyebrow")}</p>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("queueTitle")}</h2>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("queueDescription")}</p>
        <ul className="flex flex-wrap gap-2 pt-1" aria-label={t("scopeLabel")}>
          {scopes.map((scope) => (
            <li key={scope} className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground">
              {scope}
            </li>
          ))}
        </ul>
      </header>
      <AdminListingsWorkspace />
    </section>
  );
}

export async function AdminListingReviewPage({ id }: { id: string }) {
  const parsedId = adminListingIdSchema.safeParse({ id });
  if (!parsedId.success) notFound();

  const { grants, scopes } = await getListingModerationAccess();
  const t = await getTranslations("AdminListings");

  if (grants.length === 0) {
    return (
      <section className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6">
        <AccessDenied />
      </section>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">{t("eyebrow")}</p>
        <ul className="flex flex-wrap gap-2" aria-label={t("scopeLabel")}>
          {scopes.map((scope) => (
            <li key={scope} className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground">
              {scope}
            </li>
          ))}
        </ul>
      </header>
      <AdminListingReview id={parsedId.data.id} />
    </section>
  );
}
