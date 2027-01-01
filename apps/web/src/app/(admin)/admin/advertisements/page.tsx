import { AdminTickerCampaignsPage } from "@/features/admin-ticker-campaigns/admin-ticker-campaigns-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminAdvertisements", true);
}

export default function AdminAdvertisementsRoute() {
  return <AdminTickerCampaignsPage />;
}
