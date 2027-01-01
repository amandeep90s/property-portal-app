import { AccountSettingsPage } from "@/features/account/account-settings-page";
import { pageMetadata } from "@/lib/page-metadata";

export function generateMetadata() {
  return pageMetadata("accountSettings", true);
}

export default function AccountSettingsRoute() {
  return <AccountSettingsPage />;
}
