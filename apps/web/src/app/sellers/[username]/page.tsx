import { getSellerMetadata, SellerProfilePage } from "@/features/listings/seller-profile-page";

type SellerPageProps = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: SellerPageProps) {
  return getSellerMetadata((await params).username);
}

export default async function SellerPage({ params }: SellerPageProps) {
  return <SellerProfilePage username={(await params).username} />;
}
