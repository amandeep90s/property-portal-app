"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ApiClientError } from "@repo/api-client";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";

export function ProtectedSessionGuard({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const session = useAuthSessionQuery();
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
