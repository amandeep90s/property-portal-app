import { MyViewingRequestsPage } from "@/features/viewing-requests/my-viewing-requests-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("viewingRequests", true);
}

export default function MyViewingRequestsRoute() {
  return <MyViewingRequestsPage />;
}
