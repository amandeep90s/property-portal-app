import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";

type LegalPageKind = "privacyPolicy" | "termsAndConditions";

export function LegalPlaceholderPage({ kind }: { kind: LegalPageKind }) {
  const t = useTranslations("Legal");

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8">
        <Link href="/" className={buttonVariants({ variant: "ghost", className: "w-fit px-2" })}>
          <ArrowLeft aria-hidden="true" />
          {t("backToMarketplace")}
        </Link>
        <header className="space-y-3 border-b border-border pb-6">
          <p className="text-sm font-medium text-muted-foreground">{t("placeholderLabel")}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t(`${kind}.title`)}</h1>
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t(`${kind}.description`)}</p>
        </header>
        <Alert>
          <FileText aria-hidden="true" />
          <AlertTitle>{t("pendingTitle")}</AlertTitle>
          <AlertDescription>{t("pendingDescription")}</AlertDescription>
        </Alert>
      </div>
    </main>
  );
}
