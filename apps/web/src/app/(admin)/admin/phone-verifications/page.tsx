import { AdminPhoneVerificationsPage } from "@/features/admin-phone-verifications/admin-phone-verifications-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminPhoneVerifications", true);
}

export default function AdminPhoneVerificationsRoute() {
  return <AdminPhoneVerificationsPage />;
}
