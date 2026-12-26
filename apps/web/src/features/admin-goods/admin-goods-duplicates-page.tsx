import { getTranslations } from "next-intl/server";

import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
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
      <Card className="max-w-2xl rounded-xl border-border/70 bg-card shadow-none" role="alert">
        <CardHeader>
          <CardTitle>{goodsT("accessDenied")}</CardTitle>
          <CardDescription>{goodsT("permissionRequired")}</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  return (
    <section className="flex w-full flex-1 flex-col gap-7">
      <WorkspacePageHeader title={t("title")} description={t("description")} />
      <AdminGoodsDuplicatesWorkspace />
    </section>
  );
}
