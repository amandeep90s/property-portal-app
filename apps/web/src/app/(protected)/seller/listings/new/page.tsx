import { SellerListingEditorPage } from "@/features/seller-listings/seller-listing-editor-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerListingNew", true);
}

export default function NewSellerListingRoute() {
  return <SellerListingEditorPage />;
}
