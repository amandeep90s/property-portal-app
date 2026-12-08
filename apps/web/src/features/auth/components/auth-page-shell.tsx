"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, House } from "lucide-react";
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
    <main className="relative flex min-h-[calc(100svh-4.5rem)] items-center justify-center overflow-hidden bg-muted/25 px-4 py-12 sm:px-6 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-muted/70 to-transparent"
      />
      <div className="relative flex w-full max-w-md flex-col gap-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 self-center rounded-md font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <House className="size-4" aria-hidden="true" />
          </span>
          <span className="font-semibold tracking-tight">{t("brand")}</span>
        </Link>
        <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 bg-card/95 py-0 shadow-lg shadow-foreground/[0.04]">
          <CardHeader className="gap-3 px-6 pt-7 sm:px-8 sm:pt-8">
            <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
            <CardDescription className="text-sm leading-6">{description}</CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-6 sm:px-8 sm:pb-8">{children}</CardContent>
          {footer && (
            <CardFooter className="justify-center border-t border-border/70 bg-muted/20 px-6 py-4 text-center text-sm text-muted-foreground">
              {footer}
              <ArrowUpRight aria-hidden="true" className="ml-1 size-3.5" />
            </CardFooter>
          )}
        </Card>
      </div>
    </main>
  );
}
