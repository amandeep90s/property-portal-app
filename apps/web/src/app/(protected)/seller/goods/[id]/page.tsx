import { SellerGoodsEditorPage } from "@/features/seller-goods/seller-goods-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerGoodsDraft", true);
}

export default async function SellerGoodsDraftRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SellerGoodsEditorPage draftId={id} />;
}
