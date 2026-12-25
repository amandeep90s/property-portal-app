import type { ReactNode } from "react";

export function PublicPageLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-w-0 flex-1 bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-8 sm:gap-12 sm:px-6 sm:py-12 lg:gap-14 lg:px-8">
        {children}
      </div>
    </main>
  );
}
