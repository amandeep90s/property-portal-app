import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { buttonVariants } from "@/components/ui/button";

export async function ServiceNotFound() {
  const t = await getTranslations("Services");
  return (
    <main className="mx-auto w-full container space-y-4 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-semibold">{t("notFound")}</h1>
      <Link href="/services" className={buttonVariants({ variant: "outline" })}>
        {t("browse")}
      </Link>
    </main>
  );
}
