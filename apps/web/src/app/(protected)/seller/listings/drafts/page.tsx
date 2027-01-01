import { SellerListingsPage } from "@/features/seller-listings/seller-listings-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerListingDrafts", true);
}

export default function SellerListingDraftsRoute() {
  return <SellerListingsPage group="DRAFTS" />;
}
