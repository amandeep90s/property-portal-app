import { getTranslations } from "next-intl/server";

import type { AdminAccessResponse } from "@repo/contracts";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";

import { AdminSupportWorkspace } from "./components/admin-support-workspace";

type AdminGrant = AdminAccessResponse["grants"][number];

function hasGlobalUserSupportGrant(grants: AdminGrant[]) {
  return grants.some((grant) => grant.permission === "USER_SUPPORT" && grant.scopeType === "GLOBAL");
}

export async function AdminSupportPage({ section = "users" }: { section?: "users" | "privacy" }) {
  const [access, t] = await Promise.all([getCurrentAdminAccess(), getTranslations("AdminSupport")]);

  if (!hasGlobalUserSupportGrant(access.grants)) {
    return (
      <section className="flex w-full flex-1 flex-col gap-7">
        <Card className="max-w-2xl rounded-xl border-border/70 bg-card shadow-none" role="alert">
          <CardHeader>
            <CardTitle>{t("accessDeniedTitle")}</CardTitle>
            <CardDescription>{t("accessDeniedDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Alert>
              <AlertDescription>{t("apiAuthorizationNote")}</AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="flex w-full flex-1 flex-col gap-7">
      <WorkspacePageHeader
        title={section === "users" ? t("usersTitle") : t("privacyRequestsTitle")}
        description={section === "users" ? t("usersDescription") : t("privacyRequestsDescription")}
        eyebrow={t("eyebrow")}
      />
      {section === "privacy" && (
        <Alert>
          <AlertDescription>{t("privacyHandlingNotice")}</AlertDescription>
        </Alert>
      )}
      <AdminSupportWorkspace section={section} />
    </section>
  );
}
