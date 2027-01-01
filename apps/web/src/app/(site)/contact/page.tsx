import { ContactPage } from "@/features/public-information/contact-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("contact");
}

export default function Page() {
  return <ContactPage />;
}
