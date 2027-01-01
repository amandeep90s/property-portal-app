import { AdminListingsPage } from "@/features/admin-listings/admin-listings-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminListings", true);
}

export default function AdminListingsRoute() {
  return <AdminListingsPage />;
}
