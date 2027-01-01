import { AdminModerationPage } from "@/features/admin-moderation/admin-moderation-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminReviews", true);
}

export default function Page() {
  return <AdminModerationPage queue="reviews" />;
}
