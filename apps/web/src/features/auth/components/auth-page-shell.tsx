"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { House } from "lucide-react";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from "@/components/ui/card";

type AuthPageShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthPageShell({ title, description, children, footer }: AuthPageShellProps) {
  const t = useTranslations("Auth");

  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4 py-8 sm:px-6">
      <div className="flex w-full max-w-md flex-col gap-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 self-center rounded-md font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <House className="size-5" aria-hidden="true" />
          <span>{t("brand")}</span>
        </Link>
        <Card>
          <CardHeader>
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
          {footer && (
            <CardFooter className="justify-center text-center text-sm text-muted-foreground">{footer}</CardFooter>
          )}
        </Card>
      </div>
    </main>
  );
}
