import { PrivacyRequestsPage } from "@/features/privacy-requests/privacy-requests-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("accountPrivacyRequests", true);
}

export default function PrivacyRequestsRoute() {
  return <PrivacyRequestsPage />;
}
