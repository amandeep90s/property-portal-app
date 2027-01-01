import { SellerGoodsEditorPage } from "@/features/seller-goods/seller-goods-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerGoodsNew", true);
}

export default function NewSellerGoodsRoute() {
  return <SellerGoodsEditorPage draftId={null} />;
}
