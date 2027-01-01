import { AdminDashboardPage } from "@/features/admin-support/admin-dashboard-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminDashboard", true);
}

export default function AdminPage() {
  return <AdminDashboardPage />;
}
