import { getTranslations } from "next-intl/server";

import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";

import { AdminAuditLogsWorkspace } from "./components/admin-audit-logs-workspace";

export async function AdminAuditLogsPage() {
  const [t, access] = await Promise.all([getTranslations("AdminAuditLogs"), getCurrentAdminAccess()]);
  const allowed = access.grants.some((grant) => grant.permission === "AUDIT_READ" && grant.scopeType === "GLOBAL");

  return (
    <section className="flex w-full flex-1 flex-col gap-7">
      <WorkspacePageHeader title={t("title")} description={t("description")} />
      {allowed ? (
        <AdminAuditLogsWorkspace />
      ) : (
        <Alert role="alert">
          <AlertDescription>{t("accessDenied")}</AlertDescription>
        </Alert>
      )}
    </section>
  );
}
