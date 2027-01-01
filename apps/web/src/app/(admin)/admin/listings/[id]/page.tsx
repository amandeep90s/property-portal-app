import { AdminListingReviewPage } from "@/features/admin-listings/admin-listings-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminListingReview", true);
}

export default async function AdminListingReviewRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminListingReviewPage id={id} />;
}
