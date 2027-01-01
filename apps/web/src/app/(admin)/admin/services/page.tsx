import { AdminServicesPage } from "@/features/admin-services/admin-services-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminServices", true);
}

export default function Page() {
  return <AdminServicesPage />;
}
