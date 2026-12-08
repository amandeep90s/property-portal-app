import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { cn } from "cn";

export async function HomePage() {
  const homeT = await getTranslations("Home");
  const authT = await getTranslations("Auth");

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f2eb] px-4 py-10">
      <section
        className={cn(
          "w-full max-w-2xl space-y-6 rounded-3xl border border-[#eaded3]",
          "bg-white p-8 shadow-[0_24px_70px_-30px_rgba(80,45,31,0.2)] sm:p-12",
        )}
      >
        <div className="space-y-3">
          <p className="text-sm font-medium text-[#a74328]">{authT("brand")}</p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#30231e] sm:text-4xl">{homeT("title")}</h1>
          <p className="max-w-prose leading-7 text-[#76645a]">{homeT("description")}</p>
        </div>
        <nav aria-label={authT("brand")} className="flex flex-wrap gap-3">
          <Link
            href="/register"
            className={cn(
              "inline-flex h-11 items-center justify-center rounded-full px-6",
              "bg-[#b95031] text-sm font-medium text-white transition-colors hover:bg-[#a74328]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b95031]",
            )}
          >
            {authT("links.register")}
          </Link>
          <Link
            href="/login"
            className={cn(
              "inline-flex h-11 items-center justify-center rounded-full border border-[#e7d4c8] px-6",
              "text-sm font-medium text-[#744739] transition-colors hover:bg-[#fbf1e9]",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b95031]",
            )}
          >
            {authT("links.login")}
          </Link>
        </nav>
      </section>
    </main>
  );
}
