"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import { ArrowUpRight, CircleUserRound, Languages, LockKeyhole, ShieldCheck, TriangleAlert } from "lucide-react";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authApi } from "@/features/auth/lib/auth-api";

export function AccountSettingsPage() {
  const t = useTranslations("AccountSettings");
  const sessionQuery = useQuery({ queryKey: ["auth-session"], queryFn: authApi.getSession, retry: false });

  if (sessionQuery.isPending) {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <div role="status" aria-label={t("loading")} className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-5 w-96 max-w-full" />
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-48" />
            <Skeleton className="h-48" />
          </div>
        </div>
      </main>
    );
  }

  if (!sessionQuery.data) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-1 items-start px-4 py-8 sm:px-6 lg:px-8">
        <Card className="w-full max-w-xl">
          <CardHeader>
            <CardTitle>{t(needsSignIn ? "signInTitle" : "loadFailedTitle")}</CardTitle>
            <CardDescription>{t(needsSignIn ? "signInDescription" : "requestFailed")}</CardDescription>
          </CardHeader>
          <CardContent>
            {needsSignIn ? (
              <Link href="/login" className={buttonVariants()}>
                {t("signIn")}
              </Link>
            ) : (
              <Alert variant="destructive">
                <TriangleAlert aria-hidden="true" />
                <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                  <span>{t("requestFailed")}</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => void sessionQuery.refetch()}>
                    {t("retry")}
                  </Button>
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="space-y-2 border-b border-border pb-6">
        <p className="text-sm font-medium text-muted-foreground">{t("eyebrow")}</p>
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h2>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CircleUserRound className="size-4 text-muted-foreground" aria-hidden="true" />
              {t("accountTitle")}
            </CardTitle>
            <CardDescription>{t("accountDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/account" className={buttonVariants({ variant: "outline" })}>
              {t("manageAccount")}
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4 text-muted-foreground" aria-hidden="true" />
              {t("privacyTitle")}
            </CardTitle>
            <CardDescription>{t("privacyDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/account/privacy-requests" className={buttonVariants({ variant: "outline" })}>
              {t("privacyAction")}
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <LockKeyhole className="size-4 text-muted-foreground" aria-hidden="true" />
              {t("securityTitle")}
            </CardTitle>
            <CardDescription>{t("securityDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/forgot-password" className={buttonVariants({ variant: "outline" })}>
              {t("changePassword")}
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Languages className="size-4 text-muted-foreground" aria-hidden="true" />
              {t("preferencesTitle")}
            </CardTitle>
            <CardDescription>{t("preferencesDescription")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-medium">{t("languageTitle")}</p>
                <p className="text-sm text-muted-foreground">{t("languageDescription")}</p>
              </div>
              <LanguageSwitcher />
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-border pt-5">
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-medium">{t("appearanceTitle")}</p>
                <p className="text-sm text-muted-foreground">{t("appearanceDescription")}</p>
              </div>
              <ThemeToggle />
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
