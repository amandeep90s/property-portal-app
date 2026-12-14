import { ApiClientError } from "@repo/api-client";
import type { AdminDashboardResponse } from "@repo/contracts";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminDashboardCharts } from "./components/admin-dashboard-charts";
import { getAdminDashboard } from "./lib/server-admin-support-api";

export async function AdminDashboardPage() {
  const [t, locale] = await Promise.all([getTranslations("AdminSupport"), getLocale()]);
  let dashboard: AdminDashboardResponse | null = null;
  let loadFailed = false;

  try {
    dashboard = await getAdminDashboard();
  } catch (error) {
    if (error instanceof ApiClientError || error instanceof TypeError) {
      loadFailed = true;
    } else {
      throw error;
    }
  }

  const metrics = dashboard
    ? [
        ...(dashboard.verificationQueue
          ? [
              {
                label: t("metrics.verificationPending"),
                value: dashboard.verificationQueue.pending,
              },
              {
                label: t("metrics.verificationUnderReview"),
                value: dashboard.verificationQueue.underReview,
              },
            ]
          : []),
        ...(dashboard.listings
          ? [
              { label: t("metrics.listingsPending"), value: dashboard.listings.pendingReview },
              { label: t("metrics.listingsPublished"), value: dashboard.listings.published },
              { label: t("metrics.activeInventory"), value: dashboard.listings.activeInventory },
            ]
          : []),
        ...(dashboard.users ? [{ label: t("metrics.usersTotal"), value: dashboard.users.total }] : []),
        ...(dashboard.sellers
          ? [
              {
                label: t("metrics.sellersChecked"),
                value: dashboard.sellers.checkedWithPublishedListing,
              },
            ]
          : []),
        ...(dashboard.enquiries
          ? [
              { label: t("metrics.enquiriesTotal"), value: dashboard.enquiries.total },
              { label: t("metrics.enquiriesValid"), value: dashboard.enquiries.valid },
              { label: t("metrics.enquiriesSpam"), value: dashboard.enquiries.spam },
              {
                label: t("metrics.enquiriesContactRevealed"),
                value: dashboard.enquiries.contactRevealed,
              },
            ]
          : []),
      ]
    : [];

  return (
    <section className="flex w-full flex-1 flex-col gap-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">{t("eyebrow")}</p>
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("dashboardTitle")}</h2>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("dashboardDescription")}</p>
      </header>

      {loadFailed ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{t("dashboardLoadFailed")}</span>
            <Link href="/admin" className={buttonVariants({ variant: "outline", size: "sm" })}>
              {t("retry")}
            </Link>
          </AlertDescription>
        </Alert>
      ) : metrics.length === 0 ? (
        <p className="rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">{t("noMetrics")}</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {metrics.map((metric) => (
              <Card key={metric.label} className="relative overflow-hidden border-border/80 bg-card shadow-none">
                <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-primary/60" />
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{metric.label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-semibold tabular-nums">{metric.value.toLocaleString(locale)}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          {dashboard && <AdminDashboardCharts dashboard={dashboard} />}
          <p className="max-w-4xl text-xs leading-5 text-muted-foreground">{t("metricsCaveat")}</p>
        </>
      )}
    </section>
  );
}
