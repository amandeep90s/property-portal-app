import { parseServicePage } from "@/features/services/lib/service-pagination";
import { ServiceListPage } from "@/features/services/service-list-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("services");
}

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string | string[];
    categoryId?: string | string[];
    localityId?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const categoryId = typeof params.categoryId === "string" ? params.categoryId : undefined;
  const localityId = typeof params.localityId === "string" ? params.localityId : undefined;
  return <ServiceListPage page={parseServicePage(params.page)} categoryId={categoryId} localityId={localityId} />;
}
