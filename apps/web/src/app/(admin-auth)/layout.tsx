import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";

import { SiteLayout } from "@/components/layout/site-layout";
import { adminAuthClientNamespaces, pickMessages } from "@/i18n/messages";

export default async function AdminAuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={pickMessages(messages, adminAuthClientNamespaces)}>
      <SiteLayout>{children}</SiteLayout>
    </NextIntlClientProvider>
  );
}
