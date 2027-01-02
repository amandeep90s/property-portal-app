import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";

import { SiteLayout } from "@/components/layout/site-layout";
import { pickMessages, siteClientNamespaces } from "@/i18n/messages";

export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={pickMessages(messages, siteClientNamespaces)}>
      <SiteLayout>{children}</SiteLayout>
    </NextIntlClientProvider>
  );
}
