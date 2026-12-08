import { useTranslations } from "next-intl";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { PublicPageLayout } from "./public-page-layout";

export function PublicPageNotFound() {
  const t = useTranslations("ListingDetail");
  return (
    <PublicPageLayout>
      <Empty>
        <EmptyHeader>
          <EmptyTitle>
            <h1>{t("notFoundTitle")}</h1>
          </EmptyTitle>
          <EmptyDescription>{t("notFoundDescription")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </PublicPageLayout>
  );
}
