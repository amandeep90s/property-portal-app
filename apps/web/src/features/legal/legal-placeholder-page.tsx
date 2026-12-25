import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { PublicPageLayout } from "@/features/listings/components/public-page-layout";

type LegalPageKind = "privacyPolicy" | "termsAndConditions" | "grievanceRedressal";

export function LegalPlaceholderPage({ kind }: { kind: LegalPageKind }) {
  const t = useTranslations("Legal");

  return (
    <PublicPageLayout>
      <Link href="/" className={buttonVariants({ variant: "ghost", className: "w-fit px-2" })}>
        <ArrowLeft aria-hidden="true" />
        {t("backToMarketplace")}
      </Link>
      <header className="max-w-4xl space-y-4 border-b border-border pb-8">
        <p className="editorial-kicker text-muted-foreground">{t("placeholderLabel")}</p>
        <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{t(`${kind}.title`)}</h1>
        <p className="max-w-2xl text-base leading-7 text-muted-foreground">{t(`${kind}.description`)}</p>
      </header>
      <div className="max-w-4xl">
        <Alert>
          <FileText aria-hidden="true" />
          <AlertTitle>{t("pendingTitle")}</AlertTitle>
          <AlertDescription>{t("pendingDescription")}</AlertDescription>
        </Alert>
      </div>
    </PublicPageLayout>
  );
}
