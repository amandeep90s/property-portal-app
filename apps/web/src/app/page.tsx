import { getTranslations } from "next-intl/server";
import { LanguageSelector } from "@/features/language/language-selector";

export default async function HomePage() {
  const t = await getTranslations("Home");

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-bold underline">{t("title")}</h1>
      <p>{t("description")}</p>
      <LanguageSelector />
    </main>
  );
}
