"use client";

import { useAccountProfileQuery } from "@/features/account/lib/use-account-profile-query";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";

export function useSellerGoodsAccess() {
  const session = useAuthSessionQuery();
  const userId = session.data?.user.id;
  const profile = useAccountProfileQuery({ enabled: Boolean(userId), userId });
  const canManage = Boolean(profile.data?.capabilities.some((role) => role === "OWNER" || role === "DEALER"));
  return { session, userId, profile, canManage };
}
