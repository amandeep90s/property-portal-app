"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarCheck,
  CalendarClock,
  CircleUserRound,
  FilePenLine,
  House,
  HousePlus,
  Inbox,
  MessageSquareText,
  Package,
  PackagePlus,
  Search,
  TriangleAlert,
} from "lucide-react";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { WorkspacePage } from "@/components/layout/workspace-page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAccountProfileQuery } from "@/features/account/lib/use-account-profile-query";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";
import { sellerEnquiriesApi } from "@/features/seller-enquiries/lib/seller-enquiries-api";
import { sellerListingsApi } from "@/features/seller-listings/lib/seller-listings-api";
import { viewingRequestsApi } from "@/features/viewing-requests/lib/viewing-requests-api";
import { formatListingPrice } from "@/features/listings/lib/format-price";

const destinations = [
  { href: "/account", key: "account", icon: CircleUserRound },
  { href: "/saved-listings", key: "savedListings", icon: House },
  { href: "/saved-searches", key: "savedSearches", icon: Search },
  { href: "/viewing-requests", key: "viewingRequests", icon: CalendarClock },
] as const;

const workflows = [
  { href: "/seller/listings/drafts", key: "propertyListings", icon: FilePenLine },
  { href: "/seller/enquiries", key: "propertyEnquiries", icon: MessageSquareText },
  { href: "/seller/viewing-requests", key: "viewingRequests", icon: CalendarCheck },
  { href: "/seller/goods", key: "goodsListings", icon: Package },
] as const;

export default function DashboardPage() {
  const t = useTranslations("Dashboard");
  const sellerT = useTranslations("SellerListings");
  const enquiryT = useTranslations("SellerEnquiries");
  const locale = useLocale();
  const sessionQuery = useAuthSessionQuery();
  const profileQuery = useAccountProfileQuery({ enabled: Boolean(sessionQuery.data) });
  const userId = sessionQuery.data?.user.id;
  const isSeller = profileQuery.data?.capabilities.some(
    (capability) => capability === "OWNER" || capability === "DEALER",
  );
  const activeListings = useQuery({
    queryKey: ["dashboard-seller-listings", "ACTIVE", userId],
    queryFn: () => sellerListingsApi.listListings(1, "ACTIVE"),
    enabled: Boolean(userId && isSeller),
    retry: false,
  });
  const draftListings = useQuery({
    queryKey: ["dashboard-seller-listings", "DRAFTS", userId],
    queryFn: () => sellerListingsApi.listListings(1, "DRAFTS"),
    enabled: Boolean(userId && isSeller),
    retry: false,
  });
  const enquiries = useQuery({
    queryKey: ["dashboard-seller-enquiries", userId],
    queryFn: () => sellerEnquiriesApi.list(1),
    enabled: Boolean(userId && isSeller),
    retry: false,
  });
  const requestedViewings = useQuery({
    queryKey: ["dashboard-seller-viewings", userId],
    queryFn: () => viewingRequestsApi.getForSeller({ page: 1, pageSize: 20, status: "REQUESTED" }),
    enabled: Boolean(userId && isSeller),
    retry: false,
  });

  if (sessionQuery.isPending || (sessionQuery.data && profileQuery.isPending)) {
    return (
      <WorkspacePage>
        <div role="status" aria-label={t("checkingSignIn")} className="w-full space-y-6">
          <Skeleton className="h-24 w-full" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-44 w-full rounded-xl" />
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <Skeleton className="h-80 w-full rounded-xl" />
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      </WorkspacePage>
    );
  }

  if (!sessionQuery.data) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <WorkspacePage>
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

  if (profileQuery.isError) {
    return (
      <WorkspacePage>
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{t("requestFailed")}</span>
            <Button variant="outline" size="sm" onClick={() => void profileQuery.refetch()}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      </WorkspacePage>
    );
  }

  const shownDrafts = draftListings.data?.items.slice(0, 4) ?? [];
  const shownActive = activeListings.data?.items.slice(0, 4) ?? [];
  const shownEnquiries = enquiries.data?.items.slice(0, 4) ?? [];
  const shownViewings = requestedViewings.data?.items.slice(0, 4) ?? [];

  return (
    <WorkspacePage>
      <WorkspacePageHeader title={t("title")} description={t("description")} eyebrow={t("eyebrow")} />

      {isSeller ? (
        <>
          <section aria-labelledby="seller-actions-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1">
                <h2 id="seller-actions-heading" className="text-xl font-semibold tracking-tight">
                  {t("sellerWorkspace")}
                </h2>
                <p className="text-sm leading-6 text-muted-foreground">{t("sellerWorkspaceDescription")}</p>
              </div>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <QuickActionCard
                href="/seller/listings/new"
                icon={HousePlus}
                title={t("createListing")}
                description={t("createListingDescription")}
                action={t("startListing")}
              />
              <QuickActionCard
                href="/seller/goods/new"
                icon={PackagePlus}
                title={t("createGoodsListing")}
                description={t("createGoodsDescription")}
                action={t("startListing")}
              />
            </div>
          </section>

          <section aria-labelledby="seller-overview-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3">
              <div className="space-y-1">
                <h2 id="seller-overview-heading" className="text-xl font-semibold tracking-tight">
                  {t("sellerOverview")}
                </h2>
                <p className="text-sm leading-6 text-muted-foreground">{t("sellerOverviewDescription")}</p>
              </div>
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              <SellerDataPanel
                icon={FilePenLine}
                title={t("draftsTitle")}
                description={t("draftsDescription")}
                href="/seller/listings/drafts"
                action={t("openDrafts")}
                items={shownDrafts.map((listing) => ({
                  key: listing.id,
                  title: listing.title || sellerT("untitled"),
                  detail: [listing.locality, listing.cityName].filter(Boolean).join(", "),
                  href: `/seller/listings/${encodeURIComponent(listing.id)}`,
                  badge: sellerT(`status.${listing.status}`),
                }))}
                empty={draftListings.isSuccess && shownDrafts.length === 0}
                emptyText={t("noDrafts")}
                loading={draftListings.isPending}
                error={draftListings.isError}
                retry={() => void draftListings.refetch()}
              />
              <SellerDataPanel
                icon={BadgeCheck}
                title={t("activeListingsTitle")}
                description={t("activeListingsDescription")}
                href="/seller/listings"
                action={t("openListings")}
                items={shownActive.map((listing) => ({
                  key: listing.id,
                  title: listing.title || sellerT("untitled"),
                  detail: `${[listing.locality, listing.cityName].filter(Boolean).join(", ")} · ${formatListingPrice(listing.price, locale, sellerT("priceOnRequest"))}`,
                  href: "/seller/listings",
                  badge: sellerT(`status.${listing.status}`),
                }))}
                empty={activeListings.isSuccess && shownActive.length === 0}
                emptyText={t("noActiveListings")}
                loading={activeListings.isPending}
                error={activeListings.isError}
                retry={() => void activeListings.refetch()}
              />
              <SellerDataPanel
                icon={Inbox}
                title={t("enquiriesTitle")}
                description={t("enquiriesDescription")}
                href="/seller/enquiries"
                action={t("openEnquiries")}
                items={shownEnquiries.map((enquiry) => ({
                  key: enquiry.id,
                  title: enquiry.listing.title,
                  detail: `${enquiry.customerName} · ${new Date(enquiry.createdAt).toLocaleDateString(locale)}`,
                  href: "/seller/enquiries",
                  badge: enquiryT(`status.${enquiry.status}`),
                }))}
                empty={enquiries.isSuccess && shownEnquiries.length === 0}
                emptyText={t("noEnquiries")}
                loading={enquiries.isPending}
                error={enquiries.isError}
                retry={() => void enquiries.refetch()}
              />
              <SellerDataPanel
                icon={CalendarCheck}
                title={t("viewingsTitle")}
                description={t("viewingsDescription")}
                href="/seller/viewing-requests"
                action={t("openViewings")}
                items={shownViewings.map((request) => ({
                  key: request.id,
                  title: request.listing.title,
                  detail: `${new Date(request.requestedTimeWindows[0].startAt).toLocaleString(locale)} · ${request.requestedTimeWindows.length} ${t("timeOptions")}`,
                  href: "/seller/viewing-requests",
                  badge: t("requested"),
                }))}
                empty={requestedViewings.isSuccess && shownViewings.length === 0}
                emptyText={t("noViewings")}
                loading={requestedViewings.isPending}
                error={requestedViewings.isError}
                retry={() => void requestedViewings.refetch()}
              />
            </div>
          </section>

          <section aria-labelledby="seller-tools-heading" className="space-y-4">
            <h2 id="seller-tools-heading" className="text-xl font-semibold tracking-tight">
              {t("sellerTools")}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {workflows.map(({ href, key, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <Card className="h-full rounded-xl border-border/80 shadow-none transition-colors group-hover:border-primary/40 group-hover:bg-accent/40">
                    <CardContent className="flex h-full items-start gap-3 p-4">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="block text-sm font-semibold">{t(`sellerLinks.${key}`)}</span>
                        <span className="block text-xs leading-5 text-muted-foreground">
                          {t(`sellerDescriptions.${key}`)}
                        </span>
                      </span>
                      <ArrowUpRight
                        className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        </>
      ) : (
        <section aria-label={t("sectionsLabel")} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {destinations.map(({ href, key, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <Card className="h-full rounded-xl border-border/80 shadow-none transition-colors group-hover:border-primary/40 group-hover:bg-accent/40">
                <CardContent className="flex items-start gap-3 p-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="block text-sm font-semibold">{t(`links.${key}`)}</span>
                    <span className="block text-xs leading-5 text-muted-foreground">{t(`descriptions.${key}`)}</span>
                  </span>
                  <ArrowUpRight
                    className="size-4 shrink-0 text-muted-foreground group-hover:text-primary"
                    aria-hidden="true"
                  />
                </CardContent>
              </Card>
            </Link>
          ))}
        </section>
      )}
    </WorkspacePage>
  );
}

function QuickActionCard({
  href,
  icon: Icon,
  title,
  description,
  action,
}: {
  href: string;
  icon: typeof HousePlus;
  title: string;
  description: string;
  action: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card className="h-full rounded-xl border-primary/20 bg-primary/[0.035] shadow-none transition-colors group-hover:border-primary/40 group-hover:bg-primary/[0.07]">
        <CardContent className="flex min-h-36 items-center gap-4 p-5 sm:p-6">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1 space-y-1.5">
            <span className="block text-base font-semibold tracking-tight">{title}</span>
            <span className="block text-sm leading-5 text-muted-foreground">{description}</span>
            <span className="inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-primary">
              {action}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </span>
        </CardContent>
      </Card>
    </Link>
  );
}

function SellerDataPanel({
  icon: Icon,
  title,
  description,
  href,
  action,
  items,
  empty,
  emptyText,
  loading,
  error,
  retry,
}: {
  icon: typeof HousePlus;
  title: string;
  description: string;
  href: string;
  action: string;
  items: Array<{ key: string; title: string; detail: string; href: string; badge: string }>;
  empty: boolean;
  emptyText: string;
  loading: boolean;
  error: boolean;
  retry: () => void;
}) {
  const t = useTranslations("Dashboard");
  return (
    <Card className="rounded-xl border-border/80 shadow-none">
      <CardHeader className="flex flex-row items-start gap-3 space-y-0 p-5 pb-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription className="leading-5">{description}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 px-5 pb-5">
        {loading ? (
          <div role="status" aria-label={t("loadingSection")} className="space-y-2">
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-full rounded-lg" />
          </div>
        ) : error ? (
          <Alert variant="destructive" className="rounded-lg">
            <TriangleAlert aria-hidden="true" />
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>{t("sectionLoadFailed")}</span>
              <Button type="button" variant="outline" size="sm" onClick={retry}>
                {t("retry")}
              </Button>
            </AlertDescription>
          </Alert>
        ) : empty ? (
          <p className="rounded-lg border border-dashed border-border/80 bg-muted/20 px-4 py-5 text-sm leading-5 text-muted-foreground">
            {emptyText}
          </p>
        ) : (
          <div className="divide-y divide-border/70 rounded-lg border border-border/70">
            {items.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className="group flex min-w-0 items-center gap-3 p-3 outline-none first:rounded-t-lg last:rounded-b-lg hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="block truncate text-sm font-medium group-hover:text-primary">{item.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{item.detail}</span>
                </span>
                <Badge variant="outline" className="max-w-32 shrink-0 truncate text-xs">
                  {item.badge}
                </Badge>
              </Link>
            ))}
          </div>
        )}
        <Link href={href} className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2" })}>
          {action}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  );
}
