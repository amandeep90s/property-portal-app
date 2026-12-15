import { GoodsListPage } from "@/features/goods-public/goods-list-page";

export default async function GoodsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <GoodsListPage searchParams={await searchParams} />;
}
