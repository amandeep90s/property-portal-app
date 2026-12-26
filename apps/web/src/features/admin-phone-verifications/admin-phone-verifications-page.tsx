import { useTranslations } from "next-intl";

import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";

import { AdminPhoneVerificationsWorkspace } from "./components/admin-phone-verifications-workspace";

export function AdminPhoneVerificationsPage() {
  const t = useTranslations("AdminPhoneVerifications");

  return (
    <section className="flex w-full flex-1 flex-col gap-7">
      <WorkspacePageHeader title={t("title")} description={t("description")} eyebrow={t("eyebrow")} />
      <AdminPhoneVerificationsWorkspace />
    </section>
  );
}
