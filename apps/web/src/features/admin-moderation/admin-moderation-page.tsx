import { getTranslations } from "next-intl/server";

import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";

import { AdminModerationWorkspace } from "./components/admin-moderation-workspace";

export async function AdminModerationPage({ queue }: { queue: "reports" | "reviews" }) {
  const [access, t] = await Promise.all([getCurrentAdminAccess(), getTranslations("AdminModeration")]);
  if (!access.grants.some((grant) => grant.permission === "LISTING_MODERATION")) {
    return (
      <Card className="max-w-2xl rounded-xl border-border/70 bg-card shadow-none" role="alert">
        <CardHeader>
          <CardTitle>{t("accessDeniedTitle")}</CardTitle>
          <CardDescription>{t("accessDeniedDescription")}</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  return (
    <section className="flex w-full flex-1 flex-col gap-7">
      <WorkspacePageHeader
        title={t(queue === "reports" ? "reportsTitle" : "reviewsTitle")}
        description={t(queue === "reports" ? "reportsDescription" : "reviewsDescription")}
      />
      {queue === "reports" && (
        <Alert>
          <AlertDescription>{t("reportNotice")}</AlertDescription>
        </Alert>
      )}
      <AdminModerationWorkspace queue={queue} />
    </section>
  );
}
