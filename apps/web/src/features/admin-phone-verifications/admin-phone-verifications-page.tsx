import { useTranslations } from "next-intl";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { AdminPhoneVerificationsWorkspace } from "./components/admin-phone-verifications-workspace";

export function AdminPhoneVerificationsPage() {
  const t = useTranslations("AdminPhoneVerifications");

  return (
    <div className="flex w-full flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <WorkspacePageHeader title={t("title")} description={t("description")} eyebrow={t("eyebrow")} />
      <AdminPhoneVerificationsWorkspace />
    </div>
  );
}
