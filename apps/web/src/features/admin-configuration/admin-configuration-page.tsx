import { getTranslations } from "next-intl/server";
import type { AdminAccessResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";
import {
  AdminConfigurationWorkspace,
  type AdminConfigurationSection,
} from "./components/admin-configuration-workspace";

type AdminGrant = AdminAccessResponse["grants"][number];

function hasConfigurationGrant(grants: AdminGrant[]) {
  return grants.some((grant) => grant.permission === "CONFIGURATION");
}

function hasGlobalConfigurationGrant(grants: AdminGrant[]) {
  return grants.some((grant) => grant.permission === "CONFIGURATION" && grant.scopeType === "GLOBAL");
}

export async function AdminConfigurationPage({ section }: { section: AdminConfigurationSection }) {
  const [access, t] = await Promise.all([getCurrentAdminAccess(), getTranslations("AdminConfiguration")]);
  const canManageGlobalCatalog = hasGlobalConfigurationGrant(access.grants);

  return (
    <section className="flex w-full flex-1 flex-col gap-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">{t("eyebrow")}</p>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h2>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
      </header>
      {!hasConfigurationGrant(access.grants) ? (
        <Card className="max-w-2xl shadow-none" role="alert">
          <CardHeader>
            <CardTitle>{t("accessDeniedTitle")}</CardTitle>
            <CardDescription>{t("accessDeniedDescription")}</CardDescription>
          </CardHeader>
        </Card>
      ) : (section === "property-types" || section === "service-categories") && !canManageGlobalCatalog ? (
        <Card className="max-w-2xl shadow-none" role="alert">
          <CardHeader>
            <CardTitle>{t("globalAccessRequiredTitle")}</CardTitle>
            <CardDescription>{t("globalAccessRequiredDescription")}</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <>
          <Alert>
            <AlertDescription>{t("authorizationNote")}</AlertDescription>
          </Alert>
          <AdminConfigurationWorkspace section={section} canManageGlobalCatalog={canManageGlobalCatalog} />
        </>
      )}
    </section>
  );
}
