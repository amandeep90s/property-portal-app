"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ArrowLeft, CircleUserRound, TriangleAlert } from "lucide-react";
import { ApiClientError } from "@repo/api-client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authApi } from "@/features/auth/lib/auth-api";
import { accountApi } from "./lib/account-api";
import { CapabilityOptions } from "./components/capability-options";
import { ProfileEditor } from "./components/profile-editor";

export function AccountPage() {
  const t = useTranslations("Account");
  const sessionQuery = useQuery({
    queryKey: ["auth-session"],
    queryFn: authApi.getSession,
    retry: false,
  });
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
    enabled: Boolean(sessionQuery.data),
    retry: false,
  });

  if (sessionQuery.isPending) {
    return (
      <AccountFrame>
        <div role="status" aria-label={t("loading")} className="space-y-5">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
        </div>
      </AccountFrame>
    );
  }

  if (!sessionQuery.data) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <AccountFrame>
        <Card className="mx-auto max-w-xl rounded-2xl border-border/70 shadow-sm">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center sm:px-10">
            <span className="flex size-12 items-center justify-center rounded-2xl border border-border bg-muted/50">
              <CircleUserRound className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                {t(needsSignIn ? "signInTitle" : "loadFailedTitle")}
              </h1>
              <p className="text-sm leading-6 text-muted-foreground">
                {t(needsSignIn ? "signInDescription" : "requestFailed")}
              </p>
            </div>
            {needsSignIn ? (
              <Link href="/login" className={buttonVariants({ size: "lg" })}>
                {t("signIn")}
              </Link>
            ) : (
              <Button type="button" size="lg" onClick={() => void sessionQuery.refetch()}>
                {t("retry")}
              </Button>
            )}
          </CardContent>
        </Card>
      </AccountFrame>
    );
  }

  if (profileQuery.isPending) {
    return (
      <AccountFrame>
        <div role="status" aria-label={t("loading")} className="space-y-5">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
        </div>
      </AccountFrame>
    );
  }

  if (profileQuery.isError) {
    return (
      <AccountFrame>
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{t("requestFailed")}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => void profileQuery.refetch()}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      </AccountFrame>
    );
  }

  return (
    <AccountFrame>
      <header className="flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <p className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">{t("eyebrow")}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
        </div>
        <div className="flex w-fit items-center gap-2 text-sm text-muted-foreground">
          <CircleUserRound className="size-4" aria-hidden="true" />
          <span className="max-w-64 truncate">{sessionQuery.data.user.email}</span>
        </div>
      </header>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(20rem,0.75fr)]">
        <ProfileEditor key={profileQuery.data?.username ?? "new-profile"} profile={profileQuery.data} />
        <CapabilityOptions profile={profileQuery.data} />
      </div>
      <Link href="/account/privacy-requests" className={buttonVariants({ variant: "outline", className: "w-fit" })}>
        {t("privacyRequests")}
      </Link>
    </AccountFrame>
  );
}

function AccountFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("Account");
  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="mx-auto flex max-w-7xl flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Link href="/" className={buttonVariants({ variant: "ghost", className: "w-fit px-2" })}>
          <ArrowLeft aria-hidden="true" />
          {t("backToMarketplace")}
        </Link>
        {children}
      </div>
    </main>
  );
}
