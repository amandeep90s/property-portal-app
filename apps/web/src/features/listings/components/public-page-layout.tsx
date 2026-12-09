import type { ReactNode } from "react";

export function PublicPageLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-[calc(100svh-4.5rem)] bg-background">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">{children}</div>
    </main>
  );
}
