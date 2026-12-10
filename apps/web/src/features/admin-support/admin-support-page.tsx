import { getTranslations } from "next-intl/server";
import type { AdminAccessResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminSupportWorkspace } from "./components/admin-support-workspace";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";

type AdminGrant = AdminAccessResponse["grants"][number];

function hasGlobalUserSupportGrant(grants: AdminGrant[]) {
  return grants.some((grant) => grant.permission === "USER_SUPPORT" && grant.scopeType === "GLOBAL");
}

export async function AdminSupportPage() {
  const [access, t] = await Promise.all([getCurrentAdminAccess(), getTranslations("AdminSupport")]);

  if (!hasGlobalUserSupportGrant(access.grants)) {
    return (
      <section className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6">
        <Card className="max-w-2xl shadow-none" role="alert">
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
    <section className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">{t("eyebrow")}</p>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("supportTitle")}</h2>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("supportDescription")}</p>
      </header>
      <Alert>
        <AlertDescription>{t("privacyHandlingNotice")}</AlertDescription>
      </Alert>
      <AdminSupportWorkspace />
    </section>
  );
}
