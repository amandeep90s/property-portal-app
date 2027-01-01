import { SellerGoodsListingsPage } from "@/features/seller-goods/seller-goods-listings-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerGoodsListings", true);
}

export default function Page() {
  return <SellerGoodsListingsPage />;
}
