import { DealerDirectoryPage } from "@/features/public-information/dealer-directory-page";

type PageProps = {
  searchParams: Promise<{ page?: string }>;
};

export default function Page({ searchParams }: PageProps) {
  return <DealerDirectoryPage searchParams={searchParams} />;
}
