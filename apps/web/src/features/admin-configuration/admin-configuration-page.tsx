import { getTranslations } from "next-intl/server";

import type { AdminAccessResponse } from "@repo/contracts";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";

import {
  type AdminConfigurationSection,
  AdminConfigurationWorkspace,
} from "./components/admin-configuration-workspace";
import { getLocalityScopes } from "./lib/locality-scopes";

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
    <section className="flex w-full flex-1 flex-col gap-7">
      <WorkspacePageHeader title={t("title")} description={t("description")} eyebrow={t("eyebrow")} />
      {!hasConfigurationGrant(access.grants) ? (
        <Card className="max-w-2xl rounded-xl border-border/70 bg-card shadow-none" role="alert">
          <CardHeader>
            <CardTitle>{t("accessDeniedTitle")}</CardTitle>
            <CardDescription>{t("accessDeniedDescription")}</CardDescription>
          </CardHeader>
        </Card>
      ) : (section === "property-types" || section === "service-categories") && !canManageGlobalCatalog ? (
        <Card className="max-w-2xl rounded-xl border-border/70 bg-card shadow-none" role="alert">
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
          <AdminConfigurationWorkspace
            section={section}
            canManageGlobalCatalog={canManageGlobalCatalog}
            localityScopes={getLocalityScopes(access.grants)}
          />
        </>
      )}
    </section>
  );
}
