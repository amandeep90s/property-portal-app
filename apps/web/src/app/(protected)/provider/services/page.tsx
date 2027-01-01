import { ProviderServicesPage } from "@/features/services/provider-services-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("providerServices", true);
}

export default function Page() {
  return <ProviderServicesPage />;
}
