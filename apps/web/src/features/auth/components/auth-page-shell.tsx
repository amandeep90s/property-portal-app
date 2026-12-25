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
  const publicT = useTranslations("PublicPages");

  return (
    <main className="flex flex-1 items-center justify-center bg-muted/20 px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex w-full max-w-md flex-col gap-6">
        <div className="space-y-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-md text-sm font-semibold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <span className="flex size-9 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
              <House className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
            </span>
            {t("brand")}
          </Link>
          <p className="pl-12 text-sm text-muted-foreground">{publicT("heroVisualDescription")}</p>
        </div>
        <Card className="gap-0 overflow-hidden rounded-2xl border border-border/70 bg-card py-0 shadow-sm ring-0">
          <CardHeader className="gap-3 px-6 pt-7 sm:px-8 sm:pt-8">
            <h1 className="text-3xl leading-tight font-medium tracking-tight sm:text-4xl">{title}</h1>
            <CardDescription className="text-sm leading-6">{description}</CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-7 sm:px-8 sm:pb-8">{children}</CardContent>
          {footer && (
            <CardFooter className="justify-center border-t border-border/70 bg-muted/30 px-6 py-4 text-center text-sm text-muted-foreground">
              {footer}
              <ArrowUpRight aria-hidden="true" className="ml-1 size-3.5" />
            </CardFooter>
          )}
        </Card>
      </div>
    </main>
  );
}
