import "server-only";

import { cookies } from "next/headers";
import { hasLocale } from "next-intl";

import { localeCookie, locales } from "@/i18n/locales";

export async function setLocaleCookie(locale: unknown) {
  if (typeof locale !== "string" || !hasLocale(locales, locale)) {
    throw new Error("Unsupported locale");
  }

  (await cookies()).set(localeCookie, locale, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
}
