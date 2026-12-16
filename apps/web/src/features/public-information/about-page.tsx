import { Compass, HeartHandshake, Sprout } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PublicPageLayout } from "@/features/listings/components/public-page-layout";

const values = [
  { key: "vision", icon: Compass },
  { key: "mission", icon: Sprout },
  { key: "approach", icon: HeartHandshake },
] as const;

export async function AboutPage() {
  const t = await getTranslations("About");
  return (
    <PublicPageLayout>
      <header className="grid gap-6 border-b border-border pb-10 lg:grid-cols-2 lg:items-end lg:gap-12">
        <div className="space-y-5">
          <Badge variant="outline">{t("sampleLabel")}</Badge>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{t("title")}</h1>
          <p className="max-w-xl text-lg leading-8 text-muted-foreground">{t("description")}</p>
        </div>
        <p className="max-w-xl border-l-2 border-primary/30 pl-5 text-sm leading-7 text-muted-foreground">
          {t("sampleNotice")}
        </p>
      </header>
      <section aria-labelledby="about-story" className="grid gap-6 py-3 lg:grid-cols-2 lg:gap-12">
        <h2 id="about-story" className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {t("storyTitle")}
        </h2>
        <div className="space-y-4 text-base leading-8 text-muted-foreground">
          <p>{t("storyFirst")}</p>
          <p>{t("storySecond")}</p>
        </div>
      </section>
      <div className="grid gap-6 border-y border-border py-10 md:grid-cols-3">
        {values.map(({ key, icon: Icon }) => (
          <section key={key} aria-labelledby={`about-${key}`} className="space-y-4">
            <Icon className="size-7 text-primary" aria-hidden="true" />
            <h2 id={`about-${key}`} className="text-xl font-semibold">
              {t(`${key}.title`)}
            </h2>
            <p className="text-sm leading-7 text-muted-foreground">{t(`${key}.description`)}</p>
          </section>
        ))}
      </div>
      <section className="flex flex-wrap items-center justify-between gap-6 rounded-xl bg-secondary p-6 sm:p-8">
        <h2 className="text-2xl font-semibold tracking-tight">{t("nextTitle")}</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/team" className={buttonVariants({ variant: "outline" })}>
            {t("teamLink")}
          </Link>
          <Link href="/contact" className={buttonVariants()}>
            {t("contactLink")}
          </Link>
        </div>
      </section>
    </PublicPageLayout>
  );
}
