"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { adminAuthApi } from "@/features/admin-auth/lib/admin-auth-api";
import { authApi } from "@/features/auth/lib/auth-api";
import { type AuthSyncScope, broadcastSignOut } from "@/features/auth/lib/auth-sync";
import { authSessionQueryKey } from "@/features/auth/lib/use-auth-session-query";

export function useSignOut(scope: AuthSyncScope) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: scope === "admin" ? adminAuthApi.logout : authApi.logout,
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      if (scope === "user") {
        queryClient.setQueryData(authSessionQueryKey, null);
      }
      broadcastSignOut(scope);
      router.replace(scope === "admin" ? "/admin/login" : "/login");
      router.refresh();
    },
  });
}
