"use client";

import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from "@/components/ui/card";

type AuthPageShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthPageShell({ title, description, children, footer }: AuthPageShellProps) {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-background px-4 py-12 sm:px-6 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-linear-to-b from-secondary/50 to-transparent"
      />
      <div className="relative flex w-full max-w-md flex-col gap-6">
        <Card className="gap-0 overflow-hidden rounded-lg border-border bg-card py-0 shadow-sm">
          <CardHeader className="gap-3 px-6 pt-7 sm:px-8 sm:pt-8">
            <h1 className="text-3xl leading-tight font-semibold tracking-tight">{title}</h1>
            <CardDescription className="text-sm leading-6">{description}</CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-6 sm:px-8 sm:pb-8">{children}</CardContent>
          {footer && (
            <CardFooter className="justify-center border-t border-border bg-muted/40 px-6 py-4 text-center text-sm text-muted-foreground">
              {footer}
              <ArrowUpRight aria-hidden="true" className="ml-1 size-3.5" />
            </CardFooter>
          )}
        </Card>
      </div>
    </main>
  );
}
