import { getTranslations } from "next-intl/server";

export async function ServiceLoading() {
  const t = await getTranslations("Services");
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <p role="status">{t("loading")}</p>
    </main>
  );
}
