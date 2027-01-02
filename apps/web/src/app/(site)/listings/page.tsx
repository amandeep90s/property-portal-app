import { ListingsPageServer } from "@/features/listings/listings-page-server";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("listings");
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <ListingsPageServer searchParams={await searchParams} />;
}
