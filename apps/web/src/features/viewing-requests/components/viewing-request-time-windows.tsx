"use client";

import { useLocale, useTranslations } from "next-intl";
import { CalendarDays } from "lucide-react";

export function ViewingRequestTimeWindows({ windows }: { windows: { startAt: string; endAt: string }[] }) {
  const t = useTranslations("ViewingRequests");
  const locale = useLocale();

  return (
    <div className="grid gap-2">
      <h2 className="text-sm font-medium">{t("requestedWindows")}</h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {windows.map((window, index) => (
          <li key={`${window.startAt}-${index}`} className="rounded-lg border border-border bg-background p-3 text-sm">
            <span className="block text-xs text-muted-foreground">{t("optionNumber", { number: index + 1 })}</span>
            <span className="mt-1 flex items-start gap-2 font-medium">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>
                {new Date(window.startAt).toLocaleString(locale)} – {new Date(window.endAt).toLocaleString(locale)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
