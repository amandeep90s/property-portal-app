import { Mail, Phone } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { BrandLogo } from "@/components/layout/brand-logo";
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
          fullWidth ? "px-4 sm:px-6 lg:px-8" : "container px-4 sm:px-6 lg:px-8",
        )}
      >
        <div className="col-span-2 sm:col-span-3 lg:col-span-1">
          <Link
            href="/"
            aria-label={authT("brand")}
            className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <BrandLogo className="h-12 w-24" />
          </Link>
          <p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">{publicT("heroVisualDescription")}</p>
          <address className="mt-2 flex flex-col gap-2 text-sm not-italic text-muted-foreground">
            <p className="flex items-center gap-2">
              <Mail className="size-4 shrink-0" aria-hidden="true" />
              <a
                href={`mailto:${t("dummySupportEmail")}`}
                className="rounded-sm hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {t("dummySupportEmail")}
              </a>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="size-4 shrink-0" aria-hidden="true" />
              <a
                href={`tel:${t("dummyContactNumber").replace(/\s/g, "")}`}
                className="rounded-sm hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {t("dummyContactNumber")}
              </a>
            </p>
          </address>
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
          <Link href="/dealers" className={linkClassName}>
            {t("agentsDealers")}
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
          <Link href="/grievance-redressal" className={linkClassName}>
            {t("grievanceRedressal")}
          </Link>
        </nav>
      </div>
      <div className="border-t border-border/60">
        <p
          className={cn(
            "mx-auto w-full py-4 text-center text-xs text-muted-foreground",
            fullWidth ? "px-4 sm:px-6 lg:px-8" : "container px-4 sm:px-6 lg:px-8",
          )}
        >
          {t.rich("copyright", {
            year,
            brand: (chunks) => (
              <Link
                href="/"
                className="rounded-sm font-medium text-primary hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {chunks}
              </Link>
            ),
          })}
        </p>
      </div>
    </footer>
  );
}
