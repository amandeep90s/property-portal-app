import { AccountPage } from "@/features/account/account-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("account", true);
}

export default function AccountRoute() {
  return <AccountPage />;
}
