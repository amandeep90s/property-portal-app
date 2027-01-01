import { SellerListingsPage } from "@/features/seller-listings/seller-listings-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerListings", true);
}

export default function SellerListingsRoute() {
  return <SellerListingsPage group="ACTIVE" />;
}
