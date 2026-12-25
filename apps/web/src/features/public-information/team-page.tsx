import { UserRound } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PublicPageLayout } from "@/features/listings/components/public-page-layout";

const members = ["first", "second", "third"] as const;

export async function TeamPage() {
  const t = await getTranslations("Team");

  return (
    <PublicPageLayout>
      <header className="max-w-4xl space-y-4 border-b border-border pb-8">
        <Badge variant="outline">{t("sampleLabel")}</Badge>
        <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="max-w-2xl text-lg leading-8 text-muted-foreground">{t("description")}</p>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("sampleNotice")}</p>
      </header>

      <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((member) => (
          <li key={member}>
            <Card className="h-full border-0 border-t border-border bg-transparent py-0 shadow-none ring-0">
              <CardHeader className="gap-4 px-0 pt-6">
                <div
                  aria-hidden="true"
                  className="flex aspect-[4/3] w-full items-center justify-center rounded-xl border border-border bg-muted/30 text-muted-foreground"
                >
                  <UserRound className="size-12" strokeWidth={1} />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-medium">{t(`members.${member}.name`)}</h2>
                  <p className="text-sm text-muted-foreground">{t(`members.${member}.role`)}</p>
                </div>
              </CardHeader>
              <CardContent className="px-0">
                <p className="text-sm leading-6 text-muted-foreground">{t(`members.${member}.bio`)}</p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      <section className="flex flex-wrap items-center justify-between gap-5 border-y border-border py-7">
        <h2 className="text-xl font-medium">{t("contactTitle")}</h2>
        <Link href="/contact" className={buttonVariants()}>
          {t("contactLink")}
        </Link>
      </section>
    </PublicPageLayout>
  );
}
