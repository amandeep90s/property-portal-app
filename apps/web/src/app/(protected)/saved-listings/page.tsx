import { SavedListingsPage } from "@/features/listings/saved-listings-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("savedListings", true);
}

export default function SavedListingsRoute() {
  return <SavedListingsPage />;
}
