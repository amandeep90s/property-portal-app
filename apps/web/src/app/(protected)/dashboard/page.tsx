import DashboardPage from "@/features/dashboard/dashboard-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("dashboard", true);
}

export default function DashboardRoute() {
  return <DashboardPage />;
}
