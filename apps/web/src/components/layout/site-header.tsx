import Link from "next/link";
import { House } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { SessionControls } from "@/features/auth/components/session-controls";

export async function SiteHeader() {
  const t = await getTranslations("Auth");

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-3 rounded-md font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <House className="size-4" aria-hidden="true" />
          </span>
          <span className="hidden sm:inline">{t("brand")}</span>
        </Link>
        <SessionControls />
      </div>
    </header>
  );
}
