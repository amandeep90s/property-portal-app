"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authApi } from "@/features/auth/lib/auth-api";
import {
  BookmarkIcon,
  CalendarClockIcon,
  CircleUserRoundIcon,
  ClipboardListIcon,
  SearchIcon,
  TriangleAlertIcon,
} from "lucide-react";

const destinations = [
  { href: "/account", key: "account", icon: CircleUserRoundIcon },
  { href: "/saved-listings", key: "savedListings", icon: BookmarkIcon },
  { href: "/saved-searches", key: "savedSearches", icon: SearchIcon },
  { href: "/viewing-requests", key: "viewingRequests", icon: CalendarClockIcon },
  { href: "/seller/listings", key: "sellerListings", icon: ClipboardListIcon },
] as const;

export default function DashboardPage() {
  const t = useTranslations("Dashboard");
  const sessionQuery = useQuery({ queryKey: ["auth-session"], queryFn: authApi.getSession, retry: false });

  if (sessionQuery.isPending) {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <div role="status" aria-label={t("checkingSignIn")} className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-5 w-96 max-w-full" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {destinations.map(({ href }) => (
              <Skeleton key={href} className="h-36" />
            ))}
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
                <TriangleAlertIcon aria-hidden="true" />
                <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                  <span>{t("requestFailed")}</span>
                  <Button variant="outline" size="sm" onClick={() => void sessionQuery.refetch()}>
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
      <header className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">{t("eyebrow")}</p>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h2>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
      </header>
      <section aria-label={t("sectionsLabel")} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {destinations.map(({ href, key, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Card className="h-full transition-colors group-hover:border-primary/50">
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div className="space-y-2">
                  <CardTitle className="text-base">{t(`links.${key}`)}</CardTitle>
                  <CardDescription className="leading-6">{t(`descriptions.${key}`)}</CardDescription>
                </div>
                <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </CardHeader>
            </Card>
          </Link>
        ))}
      </section>
    </main>
  );
}
