import { AdminEnquiriesPage } from "@/features/admin-enquiries/admin-enquiries-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminEnquiries", true);
}

export default function AdminEnquiriesRoute() {
  return <AdminEnquiriesPage />;
}
