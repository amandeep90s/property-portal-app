import { ServiceListPage } from "@/features/services/service-list-page";
import { parseServicePage } from "@/features/services/lib/service-pagination";

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  return <ServiceListPage page={parseServicePage((await searchParams).page)} />;
}
