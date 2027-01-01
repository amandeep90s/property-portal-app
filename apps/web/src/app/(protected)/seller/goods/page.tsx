import { SellerGoodsPage } from "@/features/seller-goods/seller-goods-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerGoodsDrafts", true);
}

export default function SellerGoodsRoute() {
  return <SellerGoodsPage />;
}
