import type { CSSProperties, ReactNode } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { SiteFooter } from "@/components/layout/site-footer";
import { ProtectedSessionGuard } from "@/features/auth/components/protected-session-guard";

export default function ProtectedLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 64)",
          "--header-height": "calc(var(--spacing) * 14)",
        } as CSSProperties
      }
    >
      <AppSidebar />
      <SidebarInset className="flex min-h-dvh min-w-0 flex-col">
        <SiteHeader />
        <ProtectedSessionGuard>
          <div className="flex w-full min-w-0 flex-1 flex-col">{children}</div>
        </ProtectedSessionGuard>
        <SiteFooter fullWidth />
      </SidebarInset>
    </SidebarProvider>
  );
}
