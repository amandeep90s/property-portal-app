import { SellerEnquiriesPage } from "@/features/seller-enquiries/seller-enquiries-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerEnquiries", true);
}

export default function SellerEnquiriesRoute() {
  return <SellerEnquiriesPage />;
}
