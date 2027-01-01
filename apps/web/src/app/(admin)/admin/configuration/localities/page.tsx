import { AdminConfigurationPage } from "@/features/admin-configuration/admin-configuration-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminLocalities", true);
}

export default function Page() {
  return <AdminConfigurationPage section="localities" />;
}
