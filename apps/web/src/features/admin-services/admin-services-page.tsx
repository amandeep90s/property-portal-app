import { getTranslations } from "next-intl/server";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";
import { AdminServicesWorkspace } from "./components/admin-services-workspace";

export async function AdminServicesPage() {
  const [access, t] = await Promise.all([getCurrentAdminAccess(), getTranslations("AdminServices")]);
  if (!access.grants.some((grant) => grant.permission === "LISTING_MODERATION")) {
    return (
      <Card className="max-w-2xl shadow-none" role="alert">
        <CardHeader>
          <CardTitle>{t("accessDeniedTitle")}</CardTitle>
          <CardDescription>{t("accessDeniedDescription")}</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  return (
    <section className="flex w-full flex-1 flex-col gap-6">
      <WorkspacePageHeader title={t("title")} description={t("description")} />
      <AdminServicesWorkspace />
    </section>
  );
}
