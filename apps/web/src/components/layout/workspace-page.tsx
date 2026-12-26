import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Shared content canvas for authenticated workspace pages. */
export function WorkspacePage({ children, className, ...props }: ComponentProps<"main">) {
  return (
    <main
      className={cn("flex w-full min-w-0 flex-1 flex-col gap-8 px-4 py-7 sm:px-6 sm:py-9 lg:px-8 xl:px-10", className)}
      {...props}
    >
      {children}
    </main>
  );
}

export function WorkspacePanel({ children, className, ...props }: ComponentProps<"section">) {
  return (
    <section className={cn("min-w-0", className)} {...props}>
      {children}
    </section>
  );
}
