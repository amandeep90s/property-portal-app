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
        "inline-flex items-center gap-3 rounded-md font-semibold tracking-tight",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b95031]",
        className,
      )}
    >
      <span className="flex size-10 items-center justify-center rounded-xl bg-[#f7e5d7] text-[#b95031]">
        <House className="size-5" aria-hidden="true" />
      </span>
      <span>{t("brand")}</span>
    </Link>
  );
}

export function AuthPageShell({ title, description, children, footer }: AuthPageShellProps) {
  const t = useTranslations("Auth");

  return (
    <main className="min-h-screen bg-[#f7f2eb] p-3 sm:p-6 lg:p-8">
      <div
        className={cn(
          "mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-7xl overflow-hidden rounded-[2rem]",
          "border border-[#eaded3] bg-white shadow-[0_24px_70px_-30px_rgba(80,45,31,0.28)]",
          "sm:min-h-[calc(100vh-3rem)] lg:grid-cols-[0.9fr_1.1fr]",
        )}
      >
        <aside
          className={cn(
            "relative hidden min-h-[42rem] flex-col justify-between overflow-hidden",
            "bg-[#552e25] p-10 text-[#fff8f1] lg:flex xl:p-14",
          )}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-36 -top-24 size-[30rem] rounded-full border border-[#f4c19e]/20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 top-32 size-72 rounded-full bg-[#cf704d]/25 blur-3xl"
          />
          <div className="relative">
            <BrandLink className="text-[#fff8f1]" />
            <p className={cn("mt-24 text-xs font-semibold tracking-[0.18em]", "text-[#efb995] uppercase")}>
              {t("eyebrow")}
            </p>
            <h2 className="mt-5 max-w-lg text-4xl leading-tight font-semibold tracking-tight xl:text-5xl">
              {t("panelTitle")}
            </h2>
            <p className="mt-5 max-w-md text-base leading-7 text-[#f3e5dc]/80">{t("panelDescription")}</p>
          </div>
          <div className="relative flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#f1b58d] text-[#552e25]">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <p className="text-sm leading-6 font-medium text-[#fff8f1]">{t("panelNote")}</p>
          </div>
        </aside>

        <section
          className={cn(
            "flex items-center justify-center px-5 py-10 sm:px-10 lg:px-14",
            "[--input:#e7d9cf] [--ring:#b95031]",
          )}
        >
          <div className="w-full max-w-md">
            <div className="mb-10 lg:hidden">
              <BrandLink className="text-[#432d26]" />
            </div>
            <header className="mb-8 space-y-3">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#b95031] uppercase">{t("eyebrow")}</p>
              <h1 className={cn("text-3xl leading-tight font-semibold tracking-tight text-[#30231e]", "sm:text-4xl")}>
                {title}
              </h1>
              <p className="text-sm leading-6 text-[#76645a]">{description}</p>
            </header>
            {children}
            {footer && (
              <div className="mt-8 border-t border-[#eee4dc] pt-6 text-center text-sm text-[#76645a]">{footer}</div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
