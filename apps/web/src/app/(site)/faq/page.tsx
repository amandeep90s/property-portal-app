import { FaqPage } from "@/features/public-information/faq-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("faq");
}

export default function Page() {
  return <FaqPage />;
}
