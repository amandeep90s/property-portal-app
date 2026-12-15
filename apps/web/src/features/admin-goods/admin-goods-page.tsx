import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";
import { AdminGoodsWorkspace } from "./components/admin-goods-workspace";

export async function AdminGoodsPage() {
  const [access, t] = await Promise.all([getCurrentAdminAccess(), getTranslations("AdminGoods")]);
  if (!access.grants.some((grant) => grant.permission === "LISTING_MODERATION")) {
    return (
      <Card className="max-w-2xl shadow-none" role="alert">
        <CardHeader>
          <CardTitle>{t("accessDenied")}</CardTitle>
          <CardDescription>{t("permissionRequired")}</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  return (
    <section className="flex w-full flex-1 flex-col gap-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
        <Link href="/admin/goods-duplicates" className={buttonVariants({ variant: "outline" })}>
          {t("duplicateReview")}
        </Link>
      </header>
      <AdminGoodsWorkspace />
    </section>
  );
}
