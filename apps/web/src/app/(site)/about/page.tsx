import { AboutPage } from "@/features/public-information/about-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("about");
}

export default function Page() {
  return <AboutPage />;
}
