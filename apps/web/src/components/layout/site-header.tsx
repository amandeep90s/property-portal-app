import Link from "next/link";
import { House } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SessionControls } from "@/features/auth/components/session-controls";

export async function SiteHeader() {
  const t = await getTranslations("Auth");
  const homeT = await getTranslations("Home");

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-3 rounded-md font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <House className="size-4" aria-hidden="true" />
          </span>
          <span className="hidden sm:inline">{t("brand")}</span>
        </Link>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
          <nav aria-label={homeT("browse")} className="hidden md:block">
            <Link
              href="/"
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {homeT("browse")}
            </Link>
          </nav>
          <LanguageSwitcher />
          <ThemeToggle />
          <SessionControls />
        </div>
      </div>
    </header>
  );
}
