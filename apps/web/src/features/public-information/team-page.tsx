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
      <header className="space-y-4 border-b border-border pb-8">
        <Badge variant="outline">{t("sampleLabel")}</Badge>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="max-w-2xl text-lg leading-8 text-muted-foreground">{t("description")}</p>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("sampleNotice")}</p>
      </header>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((member) => (
          <li key={member}>
            <Card className="h-full border border-border shadow-none">
              <CardHeader className="gap-4">
                <div
                  aria-hidden="true"
                  className="flex aspect-square w-full items-center justify-center rounded-lg bg-muted text-muted-foreground"
                >
                  <UserRound className="size-16" strokeWidth={1} />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold">{t(`members.${member}.name`)}</h2>
                  <p className="text-sm text-muted-foreground">{t(`members.${member}.role`)}</p>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 text-muted-foreground">{t(`members.${member}.bio`)}</p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      <section className="flex flex-wrap items-center justify-between gap-5 rounded-xl bg-secondary p-6 sm:p-8">
        <h2 className="text-xl font-semibold">{t("contactTitle")}</h2>
        <Link href="/contact" className={buttonVariants()}>
          {t("contactLink")}
        </Link>
      </section>
    </PublicPageLayout>
  );
}
