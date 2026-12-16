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
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90">
      <div className="mx-auto flex min-h-[4.5rem] container flex-nowrap items-center justify-between gap-x-1 px-3 py-2 sm:gap-x-5 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:gap-3 sm:text-base lg:justify-self-start"
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground sm:size-9">
            <House className="size-[1.125rem]" aria-hidden="true" />
          </span>
          <span className="font-semibold tracking-tight">{t("brand")}</span>
        </Link>
        <PublicNavigation />
        <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2 lg:justify-self-end">
          <LanguageSwitcher />
          <ThemeToggle />
          <SessionControls />
        </div>
      </div>
    </header>
  );
}
