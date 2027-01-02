import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { CSSProperties, ReactNode } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ProtectedSessionGuard } from "@/features/auth/components/protected-session-guard";
import { pickMessages, protectedClientNamespaces } from "@/i18n/messages";

export default async function ProtectedLayout({ children }: Readonly<{ children: ReactNode }>) {
  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={pickMessages(messages, protectedClientNamespaces)}>
      <SidebarProvider
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 68)",
            "--header-height": "calc(var(--spacing) * 16)",
          } as CSSProperties
        }
      >
        <AppSidebar />
        <SidebarInset className="flex min-h-dvh min-w-0 flex-col bg-background">
          <SiteHeader />
          <ProtectedSessionGuard>
            <div className="flex w-full min-w-0 flex-1 flex-col bg-background">{children}</div>
          </ProtectedSessionGuard>
        </SidebarInset>
      </SidebarProvider>
    </NextIntlClientProvider>
  );
}
