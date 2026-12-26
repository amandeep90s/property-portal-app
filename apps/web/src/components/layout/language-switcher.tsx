"use client";

import { Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { setLocaleAction } from "@/i18n/locale-actions";
import { localeNames, locales } from "@/i18n/locales";

export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations("Language");
  const notificationsT = useTranslations("Notifications");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const [hasError, setHasError] = useState(false);

  function changeLanguage(nextLocale: (typeof locales)[number]) {
    setIsOpen(false);
    if (nextLocale === locale) return;
    setHasError(false);
    startTransition(async () => {
      try {
        await setLocaleAction(nextLocale);
        toast.add({ type: "success", title: notificationsT("success") });
        router.refresh();
      } catch {
        setHasError(true);
      }
    });
  }

  return (
    <div className="relative">
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger
          disabled={isPending}
          render={<Button variant="outline" size="icon" disabled={isPending} />}
        >
          <Languages className="h-[1.2rem] w-[1.2rem]" aria-hidden="true" />
          <span className="sr-only">{t(isPending ? "switching" : "toggle")}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuRadioGroup value={locale}>
            {locales.map((option) => (
              <DropdownMenuRadioItem
                key={option}
                value={option}
                lang={option}
                disabled={isPending}
                onClick={() => changeLanguage(option)}
              >
                {localeNames[option]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {hasError && (
        <div
          role="alert"
          className="absolute right-0 top-full z-50 mt-2 w-56 rounded-md border border-border bg-background p-2 text-sm text-destructive shadow-sm"
        >
          {t("error")}
        </div>
      )}
    </div>
  );
}
