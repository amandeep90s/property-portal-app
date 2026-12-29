"use client";

import { useQuery } from "@tanstack/react-query";

import { authApi } from "./auth-api";

export const authSessionQueryKey = ["auth-session"] as const;

export function useAuthSessionQuery() {
  return useQuery({
    queryKey: authSessionQueryKey,
    queryFn: authApi.getSession,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
