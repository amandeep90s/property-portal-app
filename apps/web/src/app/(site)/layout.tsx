import type { ReactNode } from "react";

export default function SiteLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <div className="flex min-h-dvh flex-col">{children}</div>;
}
