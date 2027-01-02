"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { subscribeToSignOut } from "@/features/auth/lib/auth-sync";
import { isUserProtectedPath } from "@/features/auth/lib/protected-routes";
import { authSessionQueryKey } from "@/features/auth/lib/use-auth-session-query";

export function AuthSignOutListener() {
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    return subscribeToSignOut("user", () => {
      void (async () => {
        await queryClient.cancelQueries();
        queryClient.clear();
        queryClient.setQueryData(authSessionQueryKey, null);
        if (isUserProtectedPath(window.location.pathname)) {
          router.replace("/login");
          router.refresh();
        }
      })();
    });
  }, [queryClient, router]);

  return null;
}
