"use client";

import { useQuery } from "@tanstack/react-query";
import { ApiClientError } from "@repo/api-client";
import { accountApi } from "@/features/account/lib/account-api";
import { authApi } from "@/features/auth/lib/auth-api";

export function useSellerGoodsAccess() {
  const session = useQuery({ queryKey: ["auth-session"], queryFn: authApi.getSession, retry: false });
  const userId = session.data?.user.id;
  const profile = useQuery({
    queryKey: ["account-profile", userId],
    queryFn: async () => {
      try {
        return await accountApi.getMyProfile();
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: Boolean(userId),
    retry: false,
  });
  const canManage = Boolean(profile.data?.capabilities.some((role) => role === "OWNER" || role === "DEALER"));
  return { session, userId, profile, canManage };
}
