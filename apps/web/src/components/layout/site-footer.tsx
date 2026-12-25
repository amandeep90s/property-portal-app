import Link from "next/link";
import { House } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";

export async function SiteFooter({ fullWidth = false }: Readonly<{ fullWidth?: boolean }>) {
  const t = await getTranslations("Footer");
  const authT = await getTranslations("Auth");
  const goodsT = await getTranslations("GoodsPublic");
  const publicT = await getTranslations("PublicPages");
  const servicesT = await getTranslations("Services");
  const year = new Date().getFullYear();
  const linkClassName =
    "inline-flex w-fit rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
  const groupHeadingClassName = "editorial-kicker text-muted-foreground";

  return (
    <footer className="mt-auto border-t border-border/70 bg-card/40">
      <div
        className={cn(
          "mx-auto grid w-full grid-cols-2 gap-x-8 gap-y-10 py-10 sm:grid-cols-3 sm:gap-x-10 sm:py-12 lg:grid-cols-[minmax(13rem,1.35fr)_repeat(3,minmax(0,1fr))] lg:gap-12",
          fullWidth ? "px-4 sm:px-6 lg:px-8" : "max-w-7xl px-4 sm:px-6 lg:px-8",
        )}
      >
        <div className="col-span-2 sm:col-span-3 lg:col-span-1">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-md text-sm font-semibold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <span className="flex size-9 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
              <House className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span>{authT("brand")}</span>
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-6 text-muted-foreground">{publicT("heroVisualDescription")}</p>
        </div>

        <nav aria-label={t("discover")} className="flex flex-col items-start gap-3">
          <h2 className={groupHeadingClassName}>{t("discover")}</h2>
          <Link href="/listings" className={linkClassName}>
            {t("browse")}
          </Link>
          <Link href="/goods" className={linkClassName}>
            {goodsT("browse")}
          </Link>
          <Link href="/services" className={linkClassName}>
            {servicesT("browse")}
          </Link>
        </nav>

        <nav aria-label={t("company")} className="flex flex-col items-start gap-3">
          <h2 className={groupHeadingClassName}>{t("company")}</h2>
          <Link href="/about" className={linkClassName}>
            {t("about")}
          </Link>
          <Link href="/faq" className={linkClassName}>
            {t("faq")}
          </Link>
          <Link href="/contact" className={linkClassName}>
            {t("contact")}
          </Link>
          <Link href="/team" className={linkClassName}>
            {t("team")}
          </Link>
        </nav>

        <nav aria-label={t("legal")} className="flex flex-col items-start gap-3">
          <h2 className={groupHeadingClassName}>{t("legal")}</h2>
          <Link href="/privacy-policy" className={linkClassName}>
            {t("privacyPolicy")}
          </Link>
          <Link href="/terms-and-conditions" className={linkClassName}>
            {t("termsAndConditions")}
          </Link>
        </nav>
      </div>
      <div className="border-t border-border/60">
        <p
          className={cn(
            "mx-auto w-full py-4 text-xs text-muted-foreground",
            fullWidth ? "px-4 sm:px-6 lg:px-8" : "max-w-7xl px-4 sm:px-6 lg:px-8",
          )}
        >
          {t("copyright", { year })}
        </p>
      </div>
    </footer>
  );
}
