"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/features/auth/lib/auth-api";

export function AuthGuestGuard({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const session = useQuery({
    queryKey: ["auth-session"],
    queryFn: authApi.getSession,
    retry: false,
  });

  useEffect(() => {
    if (session.data) router.replace("/dashboard");
  }, [router, session.data]);

  if (session.isPending || session.data) return null;
  return children;
}
