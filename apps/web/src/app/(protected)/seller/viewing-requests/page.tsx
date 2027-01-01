import { SellerViewingRequestsPage } from "@/features/viewing-requests/seller-viewing-requests-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerViewingRequests", true);
}

export default function SellerViewingRequestsRoute() {
  return <SellerViewingRequestsPage />;
}
