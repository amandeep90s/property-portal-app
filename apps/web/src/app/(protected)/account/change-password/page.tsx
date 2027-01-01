import { ChangePasswordPage } from "@/features/account/change-password-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("accountChangePassword", true);
}

export default function ChangePasswordRoute() {
  return <ChangePasswordPage />;
}
