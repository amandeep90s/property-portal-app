import { UserRound } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { PublicPageLayout } from "@/features/listings/components/public-page-layout";

const members = ["first", "second", "third"] as const;

export async function TeamPage() {
  const t = await getTranslations("Team");

  return (
    <PublicPageLayout>
      <header className="max-w-3xl space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="text-base leading-7 text-muted-foreground">{t("description")}</p>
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
    </PublicPageLayout>
  );
}
