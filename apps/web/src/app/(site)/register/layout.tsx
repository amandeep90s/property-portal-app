import type { ReactNode } from "react";

import { AuthGuestGuard } from "@/features/auth/components/auth-guest-guard";

export default function RegisterLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <AuthGuestGuard>{children}</AuthGuestGuard>;
}
