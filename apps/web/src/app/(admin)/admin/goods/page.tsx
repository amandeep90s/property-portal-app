import { AdminGoodsPage } from "@/features/admin-goods/admin-goods-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminGoods", true);
}

export default function Page() {
  return <AdminGoodsPage />;
}
