import { ListingsPage } from "@/features/listings/listings-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("listings");
}

export default function Page() {
  return <ListingsPage />;
}
