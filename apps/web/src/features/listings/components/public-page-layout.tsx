import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, House } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export function PublicPageLayout({ children }: { children: ReactNode }) {
  const t = useTranslations("ListingDetail");
  const authT = useTranslations("Auth");

  return (
    <main className="min-h-svh bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <House className="size-5" aria-hidden="true" />
            {authT("brand")}
          </Link>
          <Button nativeButton={false} render={<Link href="/" />} variant="ghost">
            <ArrowLeft aria-hidden="true" />
            {t("browse")}
          </Button>
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">{children}</div>
    </main>
  );
}
