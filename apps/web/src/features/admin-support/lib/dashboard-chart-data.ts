import type { AdminDashboardResponse } from "@repo/contracts";

type MetricKey =
  | "verificationPending"
  | "verificationUnderReview"
  | "listingsPending"
  | "listingsPublished"
  | "activeInventory"
  | "enquiriesTotal"
  | "enquiriesValid"
  | "enquiriesSpam"
  | "enquiriesContactRevealed";

type ChartGroup = {
  title: "verificationChart" | "listingsChart" | "enquiriesChart";
  items: { key: MetricKey; value: number }[];
};

export function dashboardChartData(dashboard: AdminDashboardResponse): ChartGroup[] {
  const groups: ChartGroup[] = [];
  if (dashboard.verificationQueue) {
    groups.push({
      title: "verificationChart",
      items: [
        { key: "verificationPending", value: dashboard.verificationQueue.pending },
        { key: "verificationUnderReview", value: dashboard.verificationQueue.underReview },
      ],
    });
  }
  if (dashboard.listings) {
    groups.push({
      title: "listingsChart",
      items: [
        { key: "listingsPending", value: dashboard.listings.pendingReview },
        { key: "listingsPublished", value: dashboard.listings.published },
        { key: "activeInventory", value: dashboard.listings.activeInventory },
      ],
    });
  }
  if (dashboard.enquiries) {
    groups.push({
      title: "enquiriesChart",
      items: [
        { key: "enquiriesTotal", value: dashboard.enquiries.total },
        { key: "enquiriesValid", value: dashboard.enquiries.valid },
        { key: "enquiriesSpam", value: dashboard.enquiries.spam },
        { key: "enquiriesContactRevealed", value: dashboard.enquiries.contactRevealed },
      ],
    });
  }
  return groups;
}
