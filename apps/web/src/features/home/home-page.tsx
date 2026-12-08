import Link from "next/link";
import { getTranslations } from "next-intl/server";

export async function HomePage() {
  const homeT = await getTranslations("Home");
  const authT = await getTranslations("Auth");

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <section className="w-full max-w-2xl space-y-6 rounded-3xl border border-border bg-card p-8 shadow-xl shadow-foreground/5 sm:p-12">
        <div className="space-y-3">
          <p className="text-sm font-medium text-muted-foreground">{authT("brand")}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{homeT("title")}</h1>
          <p className="max-w-prose leading-7 text-muted-foreground">{homeT("description")}</p>
        </div>
        <nav aria-label={authT("brand")} className="flex flex-wrap gap-3">
          <Link
            href="/register"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {authT("links.register")}
          </Link>
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {authT("links.login")}
          </Link>
        </nav>
      </section>
    </main>
  );
}
