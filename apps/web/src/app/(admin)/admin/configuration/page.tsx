import { getTranslations } from "next-intl/server";
import type { AdminAccessResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminConfigurationWorkspace } from "@/features/admin-configuration/components/admin-configuration-workspace";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";

type AdminGrant = AdminAccessResponse["grants"][number];

function hasConfigurationGrant(grants: AdminGrant[]) {
  return grants.some((grant) => grant.permission === "CONFIGURATION");
}

function hasGlobalConfigurationGrant(grants: AdminGrant[]) {
  return grants.some((grant) => grant.permission === "CONFIGURATION" && grant.scopeType === "GLOBAL");
}

export default async function AdminConfigurationRoute() {
  const [access, t] = await Promise.all([getCurrentAdminAccess(), getTranslations("AdminConfiguration")]);
  const hasConfigurationAccess = hasConfigurationGrant(access.grants);

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">{t("eyebrow")}</p>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h2>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
      </header>
      {!hasConfigurationAccess ? (
        <Card className="max-w-2xl shadow-none" role="alert">
          <CardHeader>
            <CardTitle>{t("accessDeniedTitle")}</CardTitle>
            <CardDescription>{t("accessDeniedDescription")}</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <>
          <Alert>
            <AlertDescription>{t("authorizationNote")}</AlertDescription>
          </Alert>
          <AdminConfigurationWorkspace canManageGlobalCatalog={hasGlobalConfigurationGrant(access.grants)} />
        </>
      )}
    </section>
  );
}
