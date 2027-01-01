import { AdminProfilePage } from "@/features/admin-auth/components/admin-profile-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminProfile", true);
}

export default function AdminProfileRoute() {
  return <AdminProfilePage />;
}
