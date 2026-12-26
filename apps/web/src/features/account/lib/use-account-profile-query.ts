"use client";

import { useQuery } from "@tanstack/react-query";

import { ApiClientError } from "@repo/api-client";

import { accountApi } from "./account-api";

export const accountProfileQueryKey = ["account-profile"] as const;

export function useAccountProfileQuery(options: { enabled?: boolean; userId?: string } = {}) {
  return useQuery({
    queryKey: options.userId ? [...accountProfileQueryKey, options.userId] : accountProfileQueryKey,
    queryFn: async () => {
      try {
        return await accountApi.getMyProfile();
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: options.enabled ?? true,
    retry: false,
  });
}
