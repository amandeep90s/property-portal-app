import { LegalPlaceholderPage } from "@/features/legal/legal-placeholder-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("privacy");
}

export default function PrivacyPolicyPage() {
  return <LegalPlaceholderPage kind="privacyPolicy" />;
}
