import type { ReactNode } from "react";

export function PublicPageLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-svh bg-muted/20">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">{children}</div>
    </main>
  );
}
