"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";

import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";

export function AuthGuestGuard({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const session = useAuthSessionQuery();

  useEffect(() => {
    if (session.data) router.replace("/dashboard");
  }, [router, session.data]);

  if (session.isPending || session.data) return null;
  return children;
}
