"use client";

import { useTranslations } from "next-intl";

import { WorkspacePage } from "@/components/layout/workspace-page";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";

import { PhoneVerificationCard } from "./components/phone-verification-card";

export function MobileVerificationPage() {
  const t = useTranslations("AccountPhoneVerification");

  return (
    <WorkspacePage>
      <WorkspacePageHeader title={t("title")} description={t("description")} />
      <PhoneVerificationCard showHeading={false} />
    </WorkspacePage>
  );
}
