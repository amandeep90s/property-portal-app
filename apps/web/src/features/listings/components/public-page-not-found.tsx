import Link from "next/link";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";

import { PublicPageLayout } from "./public-page-layout";

export function PublicPageNotFound() {
  const t = useTranslations("ListingDetail");
  return (
    <PublicPageLayout>
      <div className="mx-auto w-full max-w-xl space-y-4 rounded-2xl border border-dashed border-border bg-muted/20 py-8">
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              <h1>{t("notFoundTitle")}</h1>
            </EmptyTitle>
            <EmptyDescription>{t("notFoundDescription")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
        <Link href="/listings" className={buttonVariants({ variant: "outline", className: "mx-auto w-fit" })}>
          {t("browse")}
        </Link>
      </div>
    </PublicPageLayout>
  );
}
