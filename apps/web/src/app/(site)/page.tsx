import { redirect } from "next/navigation";

import { legacyListingSearchHref } from "@/features/listings/lib/listing-search-url";
import { HomePage } from "@/features/public-information/home-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("home");
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const legacyHref = legacyListingSearchHref(await searchParams);
  if (legacyHref) redirect(legacyHref);
  return <HomePage />;
}
