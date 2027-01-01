import { GoodsDetailPage } from "@/features/goods-public/goods-detail-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("goodsDetail");
}

export default async function GoodsDetailRoute({ params }: { params: Promise<{ id: string }> }) {
  return <GoodsDetailPage id={(await params).id} />;
}
