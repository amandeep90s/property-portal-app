import { SellerGoodsEnquiriesPage } from "@/features/seller-goods/seller-goods-enquiries-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerGoodsEnquiries", true);
}

export default function Page() {
  return <SellerGoodsEnquiriesPage />;
}
