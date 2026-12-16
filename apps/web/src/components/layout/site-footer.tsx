import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";

export async function SiteFooter({ fullWidth = false }: Readonly<{ fullWidth?: boolean }>) {
  const t = await getTranslations("Footer");
  const goodsT = await getTranslations("GoodsPublic");
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div
        className={cn(
          "mx-auto flex w-full flex-col gap-4 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8",
          !fullWidth && "container",
        )}
      >
        <p className="text-muted-foreground">{t("copyright", { year })}</p>
        <nav aria-label={t("label")} className="flex flex-wrap gap-x-5 gap-y-2">
          <Link
            href="/listings"
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {t("browse")}
          </Link>
          <Link
            href="/goods"
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {goodsT("browse")}
          </Link>
          <Link
            href="/about"
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {t("about")}
          </Link>
          <Link
            href="/faq"
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {t("faq")}
          </Link>
          <Link
            href="/contact"
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {t("contact")}
          </Link>
          <Link
            href="/team"
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {t("team")}
          </Link>
          <Link
            href="/privacy-policy"
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {t("privacyPolicy")}
          </Link>
          <Link
            href="/terms-and-conditions"
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            {t("termsAndConditions")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
