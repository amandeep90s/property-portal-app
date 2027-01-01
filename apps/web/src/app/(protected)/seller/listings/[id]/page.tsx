import { SellerListingEditorPage } from "@/features/seller-listings/seller-listing-editor-page";
import { pageMetadata } from "@/lib/page-metadata";

type SellerListingRouteProps = { params: Promise<{ id: string }> };

export function generateMetadata() {
  return pageMetadata("sellerListingEdit", true);
}

export default async function SellerListingRoute({ params }: SellerListingRouteProps) {
  const { id } = await params;
  return <SellerListingEditorPage draftId={id} />;
}
