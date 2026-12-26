import { getTranslations } from "next-intl/server";

import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";

import { AdminVerificationsWorkspace } from "./components/admin-verifications-workspace";

export async function AdminVerificationsPage({ documentError }: { documentError: boolean }) {
  const [t, access] = await Promise.all([getTranslations("AdminVerifications"), getCurrentAdminAccess()]);
  const allowed = access.grants.some((grant) => grant.permission === "SELLER_VERIFICATION");
  return (
    <section className="flex w-full flex-1 flex-col gap-7">
      <WorkspacePageHeader title={t("title")} description={t("description")} />
      {allowed && (
        <Alert>
          <AlertDescription>{t("availability")}</AlertDescription>
        </Alert>
      )}
      {allowed ? (
        <AdminVerificationsWorkspace documentError={documentError} />
      ) : (
        <Alert role="alert">
          <AlertDescription>{t("accessDenied")}</AlertDescription>
        </Alert>
      )}
    </section>
  );
}
