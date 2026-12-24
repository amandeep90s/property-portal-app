"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { WorkspacePage } from "@/components/layout/workspace-page";
import { ApiClientError } from "@repo/api-client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccountProfileQuery } from "@/features/account/lib/use-account-profile-query";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";
import {
  BookmarkIcon,
  CalendarClockIcon,
  CircleUserRoundIcon,
  ClipboardListIcon,
  InboxIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  TriangleAlertIcon,
} from "lucide-react";

const destinations = [
  { href: "/account", key: "account", icon: CircleUserRoundIcon },
  { href: "/saved-listings", key: "savedListings", icon: BookmarkIcon },
  { href: "/saved-searches", key: "savedSearches", icon: SearchIcon },
  { href: "/viewing-requests", key: "viewingRequests", icon: CalendarClockIcon },
  { href: "/seller/listings/drafts", key: "sellerListings", icon: ClipboardListIcon },
] as const;

const sellerDestinations = [
  { href: "/seller/listings/drafts", key: "propertyListings", icon: ClipboardListIcon },
  { href: "/seller/enquiries", key: "propertyEnquiries", icon: InboxIcon },
  { href: "/seller/viewing-requests", key: "viewingRequests", icon: CalendarClockIcon },
  { href: "/seller/goods", key: "goodsListings", icon: PackageIcon },
] as const;

export default function DashboardPage() {
  const t = useTranslations("Dashboard");
  const sessionQuery = useAuthSessionQuery();
  const profileQuery = useAccountProfileQuery({ enabled: Boolean(sessionQuery.data) });
  const isSeller = profileQuery.data?.capabilities.some(
    (capability) => capability === "OWNER" || capability === "DEALER",
  );

  if (sessionQuery.isPending || (sessionQuery.data && profileQuery.isPending)) {
    return (
      <WorkspacePage className="gap-6">
        <div role="status" aria-label={t("checkingSignIn")} className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-5 w-96 max-w-full" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {destinations.map(({ href }) => (
              <Skeleton key={href} className="h-36" />
            ))}
          </div>
        </div>
      </WorkspacePage>
    );
  }

  if (!sessionQuery.data) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;

    return (
      <WorkspacePage className="items-start">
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
      </WorkspacePage>
    );
  }

  return (
    <WorkspacePage>
      <WorkspacePageHeader title={t("title")} description={t("description")} eyebrow={t("eyebrow")} />
      {isSeller && (
        <section aria-labelledby="seller-workspace-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3">
            <div className="space-y-1">
              <h2 id="seller-workspace-heading" className="text-xl font-semibold tracking-tight">
                {t("sellerWorkspace")}
              </h2>
              <p className="text-sm text-muted-foreground">{t("sellerWorkspaceDescription")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/seller/listings/new" className={buttonVariants({ size: "sm" })}>
                <PlusIcon aria-hidden="true" />
                {t("createListing")}
              </Link>
              <Link href="/seller/goods/new" className={buttonVariants({ size: "sm", variant: "outline" })}>
                <PackageIcon aria-hidden="true" />
                {t("createGoodsListing")}
              </Link>
            </div>
          </div>
          <section aria-label={t("sellerSectionsLabel")} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {sellerDestinations.map(({ href, key, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <Card className="h-full border-border shadow-none transition-colors group-hover:border-primary/50">
                  <CardHeader className="gap-3 p-4">
                    <Icon className="size-5 text-primary" aria-hidden="true" />
                    <div className="space-y-1.5">
                      <CardTitle className="text-sm">{t(`sellerLinks.${key}`)}</CardTitle>
                      <CardDescription className="leading-5">{t(`sellerDescriptions.${key}`)}</CardDescription>
                    </div>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </section>
        </section>
      )}
      <section aria-label={t("sectionsLabel")} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {destinations.map(({ href, key, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Card className="h-full border-border shadow-none transition-colors group-hover:border-primary/50">
              <CardHeader className="flex flex-row items-start justify-between gap-4 p-4 sm:p-5">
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
    </WorkspacePage>
  );
}
