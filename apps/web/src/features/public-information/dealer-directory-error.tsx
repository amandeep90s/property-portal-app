"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";

export function DealerDirectoryError({ reset }: { reset: () => void }) {
  const t = useTranslations("DealerDirectory");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <main className="mx-auto flex w-full container flex-1 flex-col items-start gap-4 px-4 py-12 sm:px-6 lg:px-8">
      <p className="editorial-kicker text-muted-foreground">{t("eyebrow")}</p>
      <h1 className="font-heading text-3xl font-medium tracking-tight">{t("errorTitle")}</h1>
      <p role="alert" className="max-w-xl text-sm leading-6 text-muted-foreground">
        {t("errorDescription")}
      </p>
      <Button
        disabled={pending}
        onClick={() =>
          startTransition(() => {
            router.refresh();
            reset();
          })
        }
      >
        {pending ? t("retrying") : t("retry")}
      </Button>
    </main>
  );
}
