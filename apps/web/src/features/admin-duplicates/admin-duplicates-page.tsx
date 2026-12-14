import { getTranslations } from "next-intl/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminSubnavigation } from "@/features/admin-auth/components/admin-subnavigation";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";
import { AdminDuplicatesWorkspace } from "./components/admin-duplicates-workspace";

export async function AdminDuplicatesPage({ queue }: { queue: "candidates" | "appeals" }) {
  const [access, t] = await Promise.all([getCurrentAdminAccess(), getTranslations("AdminDuplicates")]);
  const allowed = access.grants.some((grant) => grant.permission === "LISTING_MODERATION");

  if (!allowed) {
    return (
      <Card className="max-w-2xl shadow-none" role="alert">
        <CardHeader>
          <CardTitle>{t("accessDeniedTitle")}</CardTitle>
          <CardDescription>{t("accessDeniedDescription")}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <section className="flex w-full flex-1 flex-col gap-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">{t("eyebrow")}</p>
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h2>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
      </header>
      <AdminSubnavigation
        label={t("queueNavigation")}
        activeHref={`/admin/duplicates/${queue}`}
        items={[
          { href: "/admin/duplicates/candidates", label: t("candidatesTitle") },
          { href: "/admin/duplicates/appeals", label: t("appealsTitle") },
        ]}
      />
      <Alert>
        <AlertDescription>{t("reviewNotice")}</AlertDescription>
      </Alert>
      <AdminDuplicatesWorkspace queue={queue} />
    </section>
  );
}
