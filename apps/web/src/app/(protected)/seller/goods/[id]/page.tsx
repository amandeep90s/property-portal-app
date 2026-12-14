import { SellerGoodsEditorPage } from "@/features/seller-goods/seller-goods-page";

export default async function SellerGoodsDraftRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SellerGoodsEditorPage draftId={id} />;
}
