import { LegalPlaceholderPage } from "@/features/legal/legal-placeholder-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("grievance");
}

export default function GrievanceRedressalPage() {
  return <LegalPlaceholderPage kind="grievanceRedressal" />;
}
