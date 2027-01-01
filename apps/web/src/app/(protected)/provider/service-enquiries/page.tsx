import { ProviderEnquiriesPage } from "@/features/services/provider-enquiries-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("providerEnquiries", true);
}

export default function Page() {
  return <ProviderEnquiriesPage />;
}
