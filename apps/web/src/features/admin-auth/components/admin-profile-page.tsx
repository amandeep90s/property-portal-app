"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileEditor } from "@/features/account/components/profile-editor";
import { accountApi } from "@/features/account/lib/account-api";

export function AdminProfilePage() {
  const t = useTranslations("Account");
  const adminT = useTranslations("AdminAuth");
  const profileQuery = useQuery({
    queryKey: ["account-profile"],
    queryFn: async () => {
      try {
        return await accountApi.getMyProfile();
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 404) return null;
        throw error;
      }
    },
    retry: false,
  });

  return (
    <div className="flex w-full flex-1 flex-col gap-7">
      <header className="space-y-2 border-b border-border pb-6">
        <p className="text-sm font-medium text-muted-foreground">{adminT("workspace")}</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{adminT("profileTitle")}</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{adminT("profileDescription")}</p>
      </header>
      {profileQuery.isPending ? (
        <div role="status" aria-label={t("loading")} className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-72 w-full max-w-3xl rounded-xl" />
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
        <div className="w-full max-w-3xl">
          <ProfileEditor profile={profileQuery.data} />
        </div>
      )}
    </div>
  );
}
