import { getSellerMetadata, SellerProfilePage } from "@/features/listings/seller-profile-page";

type SellerPageProps = { params: Promise<{ username: string }>; searchParams: Promise<{ listingsPage?: string }> };

export async function generateMetadata({ params }: SellerPageProps) {
  return getSellerMetadata((await params).username);
}

export default async function SellerPage({ params, searchParams }: SellerPageProps) {
  const [routeParams, query] = await Promise.all([params, searchParams]);
  const page = Number(query.listingsPage ?? "1");
  return (
    <SellerProfilePage username={routeParams.username} listingsPage={Number.isInteger(page) && page > 0 ? page : 1} />
  );
}
