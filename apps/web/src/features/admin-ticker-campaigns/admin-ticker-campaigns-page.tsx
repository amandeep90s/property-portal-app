import { getTranslations } from "next-intl/server";

import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";

import { AdminTickerCampaignsWorkspace } from "./components/admin-ticker-campaigns-workspace";

export async function AdminTickerCampaignsPage() {
  const [access, t] = await Promise.all([getCurrentAdminAccess(), getTranslations("AdminTickerCampaigns")]);
  const allowed = access.grants.some((grant) => grant.permission === "CONFIGURATION" && grant.scopeType === "GLOBAL");

  return (
    <section className="flex w-full flex-1 flex-col gap-7">
      <WorkspacePageHeader title={t("title")} description={t("description")} eyebrow={t("eyebrow")} />
      {!allowed ? (
        <Card className="max-w-2xl rounded-xl border-border/70 shadow-none" role="alert">
          <CardHeader>
            <CardTitle>{t("accessDeniedTitle")}</CardTitle>
            <CardDescription>{t("accessDeniedDescription")}</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <>
          <Alert>
            <AlertDescription>{t("freeNotice")}</AlertDescription>
          </Alert>
          <AdminTickerCampaignsWorkspace />
        </>
      )}
    </section>
  );
}
