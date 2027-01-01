import { AdminGoodsDuplicatesPage } from "@/features/admin-goods/admin-goods-duplicates-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminGoodsDuplicates", true);
}

export default function Page() {
  return <AdminGoodsDuplicatesPage />;
}
