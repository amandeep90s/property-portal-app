"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";

export function GoodsError({ reset }: { reset: () => void }) {
  const t = useTranslations("GoodsPublic");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-semibold">{t("errorTitle")}</h1>
      <p role="alert" className="text-sm text-muted-foreground">
        {t("requestFailed")}
      </p>
      <Button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(() => {
            router.refresh();
            reset();
          })
        }
      >
        {t("retry")}
      </Button>
    </main>
  );
}
