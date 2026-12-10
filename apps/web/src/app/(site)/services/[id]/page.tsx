import { ServiceDetailPage } from "@/features/services/service-detail-page";

export default async function ServicePage({ params }: { params: Promise<{ id: string }> }) {
  return <ServiceDetailPage id={(await params).id} />;
}
