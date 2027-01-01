import { LegalPlaceholderPage } from "@/features/legal/legal-placeholder-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("terms");
}

export default function TermsAndConditionsPage() {
  return <LegalPlaceholderPage kind="termsAndConditions" />;
}
