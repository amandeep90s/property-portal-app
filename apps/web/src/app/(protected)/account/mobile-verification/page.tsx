import { MobileVerificationPage } from "@/features/account/mobile-verification-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("mobileVerification", true);
}

export default function MobileVerificationRoute() {
  return <MobileVerificationPage />;
}
