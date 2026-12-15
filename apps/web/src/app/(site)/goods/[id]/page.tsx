import { GoodsDetailPage } from "@/features/goods-public/goods-detail-page";

export default async function GoodsDetailRoute({ params }: { params: Promise<{ id: string }> }) {
  return <GoodsDetailPage id={(await params).id} />;
}
