import { SellerListingEditorPage } from "@/features/seller-listings/seller-listing-editor-page";

type SellerListingRouteProps = { params: Promise<{ id: string }> };

export default async function SellerListingRoute({ params }: SellerListingRouteProps) {
  const { id } = await params;
  return <SellerListingEditorPage draftId={id} />;
}
