import Link from "next/link";
import { redirect } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { ApiClientError } from "@repo/api-client";
import type { AdminAccessResponse } from "@repo/contracts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminShell } from "@/features/admin-auth/components/admin-shell";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";
import { adminClientNamespaces, pickMessages } from "@/i18n/messages";

async function AdminAccessError() {
  const t = await getTranslations("AdminAuth");

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <Card className="w-full max-w-lg" role="alert">
        <CardHeader>
          <CardTitle>{t("accessErrorTitle")}</CardTitle>
          <CardDescription>{t("accessErrorDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/admin" className="text-sm font-medium text-foreground underline underline-offset-4">
            {t("retry")}
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}

export default async function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  let access: AdminAccessResponse;
  try {
    access = await getCurrentAdminAccess();
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 401) {
      redirect("/admin/login?resume=1");
    }
    if (error instanceof ApiClientError && error.status === 403) {
      redirect("/admin/login");
    }
    if (error instanceof ApiClientError || error instanceof TypeError) {
      return <AdminAccessError />;
    }
    throw error;
  }

  const messages = await getMessages();
  return (
    <NextIntlClientProvider messages={pickMessages(messages, adminClientNamespaces)}>
      <AdminShell grants={access.grants}>{children}</AdminShell>
    </NextIntlClientProvider>
  );
}
