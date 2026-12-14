import { getTranslations } from "next-intl/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminSubnavigation } from "@/features/admin-auth/components/admin-subnavigation";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";
import { AdminModerationWorkspace } from "./components/admin-moderation-workspace";

export async function AdminModerationPage({ queue }: { queue: "reports" | "reviews" }) {
  const [access, t] = await Promise.all([getCurrentAdminAccess(), getTranslations("AdminModeration")]);
  if (!access.grants.some((grant) => grant.permission === "LISTING_MODERATION")) {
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
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {t(queue === "reports" ? "reportsTitle" : "reviewsTitle")}
        </h2>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
          {t(queue === "reports" ? "reportsDescription" : "reviewsDescription")}
        </p>
      </header>
      <AdminSubnavigation
        label={t("queueNavigation")}
        activeHref={`/admin/moderation/${queue}`}
        items={[
          { href: "/admin/moderation/reports", label: t("reportsTitle") },
          { href: "/admin/moderation/reviews", label: t("reviewsTitle") },
        ]}
      />
      {queue === "reports" && (
        <Alert>
          <AlertDescription>{t("reportNotice")}</AlertDescription>
        </Alert>
      )}
      <AdminModerationWorkspace queue={queue} />
    </section>
  );
}
