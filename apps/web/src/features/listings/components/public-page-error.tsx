"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";

import { PublicPageLayout } from "./public-page-layout";

export function PublicPageError({ reset }: { reset: () => void }) {
  const t = useTranslations("ListingDetail");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <PublicPageLayout>
      <div className="w-full max-w-2xl space-y-6">
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>
            <h1>{t("errorTitle")}</h1>
          </AlertTitle>
          <AlertDescription>{t("errorDescription")}</AlertDescription>
        </Alert>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            disabled={isPending}
            onClick={() =>
              startTransition(() => {
                router.refresh();
                reset();
              })
            }
          >
            {t("retry")}
          </Button>
          <Link href="/listings" className={buttonVariants({ variant: "outline" })}>
            {t("browse")}
          </Link>
        </div>
      </div>
    </PublicPageLayout>
  );
}
