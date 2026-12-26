"use client";

import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";

import { useAccountProfileQuery } from "./use-account-profile-query";

/**
 * Capability flags that control which protected navigation groups are shown.
 * Flags stay false until the profile loads, so gated links never flash in.
 * Server-side authorization remains authoritative for every action.
 */
export function useAccountCapabilities() {
  const session = useAuthSessionQuery();
  const userId = session.data?.user.id;
  const profile = useAccountProfileQuery({ enabled: Boolean(userId), userId });
  const capabilities = profile.data?.capabilities ?? [];

  return {
    isSeller: capabilities.some((capability) => capability === "OWNER" || capability === "DEALER"),
    isServiceProvider: capabilities.includes("SERVICE_PROVIDER"),
  };
}
