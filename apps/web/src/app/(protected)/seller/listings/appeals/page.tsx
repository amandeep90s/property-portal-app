import { SellerListingsPage } from "@/features/seller-listings/seller-listings-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerListingAppeals", true);
}

export default function SellerListingAppealsRoute() {
  return <SellerListingsPage group="APPEALS" />;
}
