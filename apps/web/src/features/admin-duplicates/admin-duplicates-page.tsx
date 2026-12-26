import { getTranslations } from "next-intl/server";

import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";

import { AdminDuplicatesWorkspace } from "./components/admin-duplicates-workspace";

export async function AdminDuplicatesPage({ queue }: { queue: "candidates" | "appeals" }) {
  const [access, t] = await Promise.all([getCurrentAdminAccess(), getTranslations("AdminDuplicates")]);
  const allowed = access.grants.some((grant) => grant.permission === "LISTING_MODERATION");

  if (!allowed) {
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
      <WorkspacePageHeader title={t("title")} description={t("description")} eyebrow={t("eyebrow")} />
      <Alert>
        <AlertDescription>{t("reviewNotice")}</AlertDescription>
      </Alert>
      <AdminDuplicatesWorkspace queue={queue} />
    </section>
  );
}
