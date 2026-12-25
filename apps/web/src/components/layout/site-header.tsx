import Link from "next/link";
import { House } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { PublicNavigation } from "@/components/layout/public-navigation";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SessionControls } from "@/features/auth/components/session-controls";

export async function SiteHeader() {
  const t = await getTranslations("Auth");

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-xl supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto grid min-h-16 w-full max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 px-4 py-2 sm:min-h-[4.5rem] sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-x-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex min-w-0 items-center gap-2.5 whitespace-nowrap rounded-md text-sm font-semibold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:gap-3 sm:text-base lg:justify-self-start"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary sm:size-10">
            <House className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span className="truncate font-semibold tracking-[-0.02em]">{t("brand")}</span>
        </Link>
        <PublicNavigation />
        <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-1.5 lg:justify-self-end">
          <LanguageSwitcher />
          <ThemeToggle />
          <SessionControls />
        </div>
      </div>
    </header>
  );
}
