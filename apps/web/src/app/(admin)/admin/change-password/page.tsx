import { AdminChangePasswordPage } from "@/features/admin-auth/components/admin-change-password-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminChangePassword", true);
}

export default function AdminChangePasswordRoute() {
  return <AdminChangePasswordPage />;
}
