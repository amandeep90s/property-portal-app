import { GoodsListPage } from "@/features/goods-public/goods-list-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("goods");
}

export default async function GoodsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <GoodsListPage searchParams={await searchParams} />;
}
