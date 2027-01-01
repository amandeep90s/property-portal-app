import { ServiceDetailPage } from "@/features/services/service-detail-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("serviceDetail");
}

export default async function ServicePage({ params }: { params: Promise<{ id: string }> }) {
  return <ServiceDetailPage id={(await params).id} />;
}
