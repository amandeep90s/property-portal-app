import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

type PageTitleKey = keyof typeof import("../messages/en.json").PageTitles;

export async function pageMetadata(titleKey: PageTitleKey, noIndex = false): Promise<Metadata> {
  const t = await getTranslations("PageTitles");

  return {
    title: t(titleKey),
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
