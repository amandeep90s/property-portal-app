import type { ReactNode } from "react";

import { SiteLayout } from "@/components/layout/site-layout";

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return <SiteLayout>{children}</SiteLayout>;
}
