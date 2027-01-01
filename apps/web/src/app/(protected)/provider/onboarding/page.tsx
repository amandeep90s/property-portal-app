import { ProviderOnboardingPage } from "@/features/services/provider-onboarding-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("providerOnboarding", true);
}

export default function ProviderOnboardingRoute() {
  return <ProviderOnboardingPage />;
}
