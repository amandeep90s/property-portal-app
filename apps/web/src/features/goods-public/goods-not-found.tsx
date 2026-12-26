import Link from "next/link";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";

export function GoodsNotFound() {
  const t = useTranslations("GoodsPublic");
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>
            <h1>{t("notFoundTitle")}</h1>
          </EmptyTitle>
          <EmptyDescription>{t("notFoundDescription")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
      <Link href="/goods" className={buttonVariants({ variant: "outline", className: "mx-auto w-fit" })}>
        {t("back")}
      </Link>
    </main>
  );
}
