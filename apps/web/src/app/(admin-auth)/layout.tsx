import type { ReactNode } from "react";

import { SiteLayout } from "@/components/layout/site-layout";

export default function AdminAuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <SiteLayout>{children}</SiteLayout>;
}
