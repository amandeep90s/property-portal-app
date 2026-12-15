import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentAdminAccess } from "@/features/admin-auth/lib/server-admin-auth-api";
import { AdminGoodsDuplicatesWorkspace } from "./components/admin-goods-duplicates-workspace";

export async function AdminGoodsDuplicatesPage() {
  const [access, t, goodsT] = await Promise.all([
    getCurrentAdminAccess(),
    getTranslations("AdminGoodsDuplicates"),
    getTranslations("AdminGoods"),
  ]);
  if (!access.grants.some((grant) => grant.permission === "LISTING_MODERATION")) {
    return (
      <Card className="max-w-2xl shadow-none" role="alert">
        <CardHeader>
          <CardTitle>{goodsT("accessDenied")}</CardTitle>
          <CardDescription>{goodsT("permissionRequired")}</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  return (
    <section className="flex w-full flex-1 flex-col gap-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
        <Link href="/admin/goods" className={buttonVariants({ variant: "outline" })}>
          {t("goodsModeration")}
        </Link>
      </header>
      <AdminGoodsDuplicatesWorkspace />
    </section>
  );
}
