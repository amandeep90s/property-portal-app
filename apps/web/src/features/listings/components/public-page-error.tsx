"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PublicPageLayout } from "./public-page-layout";

export function PublicPageError({ reset }: { reset: () => void }) {
  const t = useTranslations("ListingDetail");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <PublicPageLayout>
      <Alert variant="destructive">
        <TriangleAlert aria-hidden="true" />
        <AlertTitle>
          <h1>{t("errorTitle")}</h1>
        </AlertTitle>
        <AlertDescription>{t("errorDescription")}</AlertDescription>
      </Alert>
      <div>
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
      </div>
    </PublicPageLayout>
  );
}
