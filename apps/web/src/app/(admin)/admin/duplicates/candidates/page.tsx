import { AdminDuplicatesPage } from "@/features/admin-duplicates/admin-duplicates-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminDuplicateCandidates", true);
}

export default function Page() {
  return <AdminDuplicatesPage queue="candidates" />;
}
