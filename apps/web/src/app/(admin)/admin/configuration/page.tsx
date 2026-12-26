import { redirect } from "next/navigation";

import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";

export default async function AdminConfigurationRoute() {
  const access = await getCurrentAdminAccess();
  const hasGlobalGrant = access.grants.some(
    (grant) => grant.permission === "CONFIGURATION" && grant.scopeType === "GLOBAL",
  );
  redirect(hasGlobalGrant ? "/admin/configuration/property-types" : "/admin/configuration/localities");
}
