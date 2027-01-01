import { SavedSearchesPage } from "@/features/listings/saved-searches-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("savedSearches", true);
}

export default function SavedSearchesRoute() {
  return <SavedSearchesPage />;
}
