"use client";

import type { ReactNode } from "react";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function WorkspaceHeader({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex min-h-16 w-full shrink-0 items-center gap-3 border-b border-border/80 bg-background/90 px-4 py-2.5 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-6 lg:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <SidebarTrigger className="-ml-1 rounded-lg border border-border/70 bg-card text-muted-foreground hover:bg-muted hover:text-foreground" />
        <Separator orientation="vertical" className="mx-1 hidden h-5 sm:block" />
        <p className="min-w-0 truncate font-heading text-base font-medium tracking-tight sm:text-lg" title={title}>
          {title}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">{children}</div>
    </header>
  );
}
