import { AdminListingReviewPage } from "@/features/admin-listings/admin-listings-page";

export default async function AdminListingReviewRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminListingReviewPage id={id} />;
}
