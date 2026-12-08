"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { House, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "cn";

type AuthPageShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
};

function BrandLink({ className = "" }: { className?: string }) {
  const t = useTranslations("Auth");

  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-3 rounded-md font-bold tracking-tight",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-auth-ink",
        className,
      )}
    >
      <span className="flex size-10 items-center justify-center rounded-lg border-2 border-auth-ink bg-auth-surface text-auth-ink">
        <House className="size-5" aria-hidden="true" />
      </span>
      <span>{t("brand")}</span>
    </Link>
  );
}

export function AuthPageShell({ title, description, children, footer }: AuthPageShellProps) {
  const t = useTranslations("Auth");

  return (
    <main className="auth-theme min-h-screen bg-auth-canvas p-4 text-auth-ink sm:p-8 lg:p-12">
      <div
        className={cn(
          "mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl overflow-hidden rounded-2xl",
          "border-2 border-auth-ink bg-auth-surface shadow-[6px_6px_0_0_var(--auth-ink)]",
          "sm:min-h-[calc(100vh-4rem)] lg:min-h-[calc(100vh-6rem)] lg:grid-cols-[0.9fr_1.1fr]",
        )}
      >
        <aside
          className={cn(
            "relative hidden min-h-[42rem] flex-col justify-between overflow-hidden",
            "border-r-2 border-auth-ink bg-auth-accent p-10 lg:flex xl:p-14",
          )}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-36 -top-24 size-[30rem] rounded-full border-2 border-auth-ink/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 top-32 size-72 rounded-full border-2 border-auth-ink/15"
          />
          <div className="relative">
            <BrandLink />
            <p className={cn("mt-24 text-xs font-semibold tracking-[0.18em]", "text-auth-ink uppercase")}>
              {t("eyebrow")}
            </p>
            <h2 className="mt-5 max-w-lg text-4xl leading-tight font-bold tracking-tight xl:text-5xl">
              {t("panelTitle")}
            </h2>
            <p className="mt-5 max-w-md text-base leading-7 text-auth-ink/80">{t("panelDescription")}</p>
          </div>
          <div className="relative flex items-center gap-4 rounded-xl border-2 border-auth-ink bg-auth-surface p-5 shadow-[4px_4px_0_0_var(--auth-ink)]">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border-2 border-auth-ink bg-auth-accent text-auth-ink">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <p className="text-sm leading-6 font-medium text-auth-ink">{t("panelNote")}</p>
          </div>
        </aside>

        <section
          className={cn(
            "flex items-center justify-center px-5 py-10 sm:px-10 lg:px-14",
            "[&_[data-slot=input]]:h-12 [&_[data-slot=input]]:border-2 [&_[data-slot=input]]:bg-auth-surface [&_[data-slot=input]]:pl-4",
          )}
        >
          <div className="w-full max-w-md">
            <div className="mb-10 lg:hidden">
              <BrandLink />
            </div>
            <header className="mb-8 space-y-3">
              <p className="text-xs font-semibold tracking-[0.16em] text-auth-muted uppercase">{t("eyebrow")}</p>
              <h1 className={cn("text-3xl leading-tight font-bold tracking-tight text-auth-ink", "sm:text-4xl")}>
                {title}
              </h1>
              <p className="text-sm leading-6 text-auth-muted">{description}</p>
            </header>
            {children}
            {footer && (
              <div className="mt-8 border-t-2 border-auth-ink/15 pt-6 text-center text-sm text-auth-muted">
                {footer}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
