import { getTranslations } from "next-intl/server";

import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";

import { AdminEnquiriesWorkspace } from "./components/admin-enquiries-workspace";

export async function AdminEnquiriesPage() {
  const [t, access] = await Promise.all([getTranslations("AdminEnquiries"), getCurrentAdminAccess()]);
  const allowed = access.grants.some((grant) => grant.permission === "USER_SUPPORT" && grant.scopeType === "GLOBAL");

  return (
    <section className="flex w-full flex-1 flex-col gap-7">
      <WorkspacePageHeader title={t("title")} description={t("description")} />
      {allowed ? (
        <AdminEnquiriesWorkspace />
      ) : (
        <Alert role="alert">
          <AlertDescription>{t("accessDenied")}</AlertDescription>
        </Alert>
      )}
    </section>
  );
}
