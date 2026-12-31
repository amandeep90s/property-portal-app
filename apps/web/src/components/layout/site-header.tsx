import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { BrandLogo } from "@/components/layout/brand-logo";
import { DemoPromotionTicker } from "@/components/layout/demo-promotion-ticker";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { PublicNavigation } from "@/components/layout/public-navigation";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SessionControls } from "@/features/auth/components/session-controls";
import { getPublicTickerCampaigns } from "@/features/ticker-campaigns/lib/server-ticker-campaigns-api";

export async function SiteHeader() {
  const t = await getTranslations("Auth");
  const campaigns = await getPublicTickerCampaigns().catch(() => []);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-xl supports-backdrop-filter:bg-background/80">
      <DemoPromotionTicker campaigns={campaigns} />
      <div className="mx-auto grid min-h-16 w-full container grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 px-4 py-2 sm:min-h-18 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-x-6 lg:px-8">
        <Link
          href="/"
          aria-label={t("brand")}
          className="inline-flex min-w-0 items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring lg:justify-self-start"
        >
          <BrandLogo className="h-12 w-24" />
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
