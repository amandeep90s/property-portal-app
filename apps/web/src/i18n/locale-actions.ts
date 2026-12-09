"use server";

import { setLocaleCookie } from "@/i18n/locale-cookie";

export async function setLocaleAction(locale: unknown) {
  await setLocaleCookie(locale);
}
