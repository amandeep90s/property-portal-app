"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ApiClientError } from "@repo/api-client";
import { authApi } from "@/features/auth/lib/auth-api";

export function ProtectedSessionGuard({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const session = useQuery({
    queryKey: ["auth-session"],
    queryFn: authApi.getSession,
    retry: false,
  });
  const signedOut =
    !session.isPending &&
    ((!session.data && !session.error) || (session.error instanceof ApiClientError && session.error.status === 401));

  useEffect(() => {
    if (signedOut) {
      router.replace("/login");
      router.refresh();
    }
  }, [router, signedOut]);

  return signedOut ? null : children;
}
