import { DealerDirectoryPage } from "@/features/public-information/dealer-directory-page";
import { pageMetadata } from "@/lib/page-metadata";

type PageProps = {
  searchParams: Promise<{ page?: string }>;
};

export function generateMetadata() {
  return pageMetadata("dealerDirectory");
}

export default function Page({ searchParams }: PageProps) {
  return <DealerDirectoryPage searchParams={searchParams} />;
}
