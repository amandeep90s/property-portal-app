import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LanguageSelector } from "@/features/language/language-selector";

export default async function HomePage() {
  const t = await getTranslations("Home");
  const auth = await getTranslations("Auth");

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-bold underline">{t("title")}</h1>
      <p>{t("description")}</p>
      <LanguageSelector />
      <nav className="flex gap-4 text-sm">
        <Link className="underline underline-offset-4" href="/properties">
          {t("browse")}
        </Link>
        <Link className="underline underline-offset-4" href="/dashboard">
          Workspace
        </Link>
        <Link className="underline underline-offset-4" href="/login">
          {auth("links.login")}
        </Link>
        <Link className="underline underline-offset-4" href="/register">
          {auth("links.register")}
        </Link>
      </nav>
    </main>
  );
}
