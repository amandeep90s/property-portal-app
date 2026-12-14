"use client";

import { useTranslations } from "next-intl";
import { AdminSubnavigation } from "@/features/admin-auth/components/admin-subnavigation";
import { LocalitiesPanel } from "./localities-panel";
import { PropertyTypesPanel } from "./property-types-panel";
import { ServiceCategoriesPanel } from "./service-categories-panel";

export type AdminConfigurationSection = "property-types" | "localities" | "service-categories";

export function AdminConfigurationWorkspace({
  section,
  canManageGlobalCatalog,
}: Readonly<{ section: AdminConfigurationSection; canManageGlobalCatalog: boolean }>) {
  const t = useTranslations("AdminConfiguration");
  const sections = [
    ...(canManageGlobalCatalog
      ? [{ id: "property-types" as const, label: t("propertyTypesTitle"), href: "/admin/configuration/property-types" }]
      : []),
    { id: "localities" as const, label: t("localitiesTitle"), href: "/admin/configuration/localities" },
    ...(canManageGlobalCatalog
      ? [
          {
            id: "service-categories" as const,
            label: t("serviceCategoriesTitle"),
            href: "/admin/configuration/service-categories",
          },
        ]
      : []),
  ];

  return (
    <div className="grid min-w-0 gap-5">
      <AdminSubnavigation
        label={t("catalogNavigation")}
        activeHref={`/admin/configuration/${section}`}
        items={sections}
      />
      {section === "property-types" && canManageGlobalCatalog && <PropertyTypesPanel />}
      {section === "localities" && <LocalitiesPanel />}
      {section === "service-categories" && canManageGlobalCatalog && <ServiceCategoriesPanel />}
    </div>
  );
}
