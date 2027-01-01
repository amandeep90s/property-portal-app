import { AdminSupportPage } from "@/features/admin-support/admin-support-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminPrivacyRequests", true);
}

export default function AdminPrivacyRequestsRoute() {
  return <AdminSupportPage section="privacy" />;
}
