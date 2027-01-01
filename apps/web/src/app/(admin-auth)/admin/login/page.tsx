import { AdminLoginForm } from "@/features/admin-auth/components/admin-login-form";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("adminLogin", true);
}

export default function AdminLoginPage() {
  return <AdminLoginForm />;
}
