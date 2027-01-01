import { SellerListingsPage } from "@/features/seller-listings/seller-listings-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerListingsReview", true);
}

export default function SellerListingsInReviewRoute() {
  return <SellerListingsPage group="IN_REVIEW" />;
}
