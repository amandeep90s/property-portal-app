import { AdminConfigurationPage } from "@/features/admin-configuration/admin-configuration-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminServiceCategories", true);
}

export default function Page() {
  return <AdminConfigurationPage section="service-categories" />;
}
