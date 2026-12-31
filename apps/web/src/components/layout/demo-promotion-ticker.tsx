"use client";

import { ArrowUpRight, Megaphone, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import type { PublicTickerCampaignResponse } from "@repo/contracts";

export function DemoPromotionTicker({ campaigns }: { campaigns: PublicTickerCampaignResponse[] }) {
  const t = useTranslations("DemoPromotions");
  const locale = useLocale();
  const [paused, setPaused] = useState(false);

  if (campaigns.length === 0) return null;

  return (
    <aside
      aria-label={t("label")}
      className="flex min-h-9 items-center gap-2 overflow-hidden border-b border-primary-foreground/15 bg-primary text-primary-foreground dark:border-border/70 dark:bg-transparent dark:text-foreground"
    >
      <div className="flex shrink-0 items-center gap-1.5 pl-3 text-[0.65rem] font-semibold tracking-wider uppercase sm:pl-6 lg:pl-8">
        <Megaphone aria-hidden="true" className="size-3.5 text-primary-foreground dark:text-primary" />
        {t("label")}
      </div>
      <div className="group/ticker min-w-0 flex-1 overflow-hidden has-[a:focus-visible]:overflow-x-auto motion-reduce:overflow-x-auto motion-reduce:scrollbar-thin">
        <div
          className="flex w-max animate-promotion-ticker group-has-[a:focus-visible]/ticker:paused group-has-[a:focus-visible]/ticker:transform-none! data-[paused=true]:paused motion-reduce:animate-none"
          data-paused={paused}
        >
          {[false, true].map((duplicate) => (
            <div
              key={String(duplicate)}
              className={`flex min-w-screen items-center justify-around ${duplicate ? "group-has-[a:focus-visible]/ticker:hidden motion-reduce:hidden" : ""}`}
              aria-hidden={duplicate || undefined}
            >
              {campaigns.map((campaign) => (
                <Link
                  key={campaign.id}
                  href={campaign.href}
                  target={campaign.openInNewTab ? "_blank" : undefined}
                  rel={campaign.openInNewTab ? "noopener noreferrer" : undefined}
                  tabIndex={duplicate ? -1 : undefined}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-sm px-4 py-1.5 text-xs font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-foreground dark:focus-visible:outline-ring sm:text-sm"
                >
                  {locale === "pa" ? campaign.titlePa : locale === "hi" ? campaign.titleHi : campaign.titleEn}
                  {campaign.openInNewTab && <span className="sr-only">{t("opensNewTab")}</span>}
                  <ArrowUpRight aria-hidden="true" className="size-3.5 text-primary-foreground dark:text-primary" />
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? t("resume") : t("pause")}
        className="mr-2 inline-flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-primary-foreground/10 dark:hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary-foreground dark:focus-visible:outline-ring sm:mr-5"
      >
        {paused ? <Play aria-hidden="true" className="size-3.5" /> : <Pause aria-hidden="true" className="size-3.5" />}
      </button>
    </aside>
  );
}
