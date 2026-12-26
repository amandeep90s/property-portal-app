"use client";

import { useTranslations } from "next-intl";

import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileEditor } from "@/features/account/components/profile-editor";
import { useAccountProfileQuery } from "@/features/account/lib/use-account-profile-query";

export function AdminProfilePage() {
  const t = useTranslations("Account");
  const adminT = useTranslations("AdminAuth");
  const profileQuery = useAccountProfileQuery();

  return (
    <div className="flex w-full flex-1 flex-col gap-7">
      <WorkspacePageHeader
        title={adminT("profileTitle")}
        description={adminT("profileDescription")}
        eyebrow={adminT("workspace")}
      />
      {profileQuery.isPending ? (
        <div role="status" aria-label={t("loading")} className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : profileQuery.isError ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{t("requestFailed")}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => void profileQuery.refetch()}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="w-full min-w-0 max-w-4xl">
          <ProfileEditor profile={profileQuery.data} />
        </div>
      )}
    </div>
  );
}
