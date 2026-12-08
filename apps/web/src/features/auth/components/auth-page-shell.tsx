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
    <main className="flex min-h-[calc(100svh-4rem)] items-center justify-center bg-muted/40 px-4 py-10 sm:px-6">
      <div className="flex w-full max-w-md flex-col gap-5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 self-center rounded-md font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <House className="size-4" aria-hidden="true" />
          </span>
          <span className="font-semibold tracking-tight">{t("brand")}</span>
        </Link>
        <Card className="border-border/70 py-0 shadow-sm">
          <CardHeader className="px-6 pt-6">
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
