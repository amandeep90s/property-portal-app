"use client";

import { useQuery } from "@tanstack/react-query";

import { unwrapApiAction } from "@/lib/api-action-result";

import { getProfileAvatarAction } from "./profile-avatar-actions";

export const profileAvatarQueryKey = (userId?: string) => ["profile-avatar", userId] as const;

export function useProfileAvatarQuery(userId?: string) {
  return useQuery({
    queryKey: profileAvatarQueryKey(userId),
    queryFn: async () => unwrapApiAction(await getProfileAvatarAction()),
    enabled: Boolean(userId),
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    retry: false,
  });
}
