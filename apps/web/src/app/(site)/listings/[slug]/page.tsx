import { getListingMetadata, ListingDetailPage } from "@/features/listings/listing-detail-page";

type ListingPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ListingPageProps) {
  return getListingMetadata((await params).slug);
}

export default async function ListingPage({ params }: ListingPageProps) {
  return <ListingDetailPage slug={(await params).slug} />;
}
