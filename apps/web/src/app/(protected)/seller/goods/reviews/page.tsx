import { SellerGoodsReviewsPage } from "@/features/seller-goods/seller-goods-reviews-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerGoodsReviews", true);
}

export default function SellerGoodsReviewsRoute() {
  return <SellerGoodsReviewsPage />;
}
