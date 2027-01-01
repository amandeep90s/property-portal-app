import { AdminSupportPage } from "@/features/admin-support/admin-support-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminSupport", true);
}

export default function AdminSupportRoute() {
  return <AdminSupportPage />;
}
