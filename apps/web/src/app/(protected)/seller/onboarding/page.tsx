import { SellerOnboardingPage } from "@/features/seller-onboarding/seller-onboarding-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("sellerOnboarding", true);
}

export default function SellerOnboardingRoute() {
  return <SellerOnboardingPage />;
}
