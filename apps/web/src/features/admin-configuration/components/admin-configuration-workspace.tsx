"use client";

import { useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LocalitiesPanel } from "./localities-panel";
import { PropertyTypesPanel } from "./property-types-panel";
import { ServiceCategoriesPanel } from "./service-categories-panel";

export function AdminConfigurationWorkspace({ canManageGlobalCatalog }: Readonly<{ canManageGlobalCatalog: boolean }>) {
  const t = useTranslations("AdminConfiguration");

  return (
    <Tabs defaultValue={canManageGlobalCatalog ? "property-types" : "localities"} className="min-w-0">
      <TabsList className="h-auto w-full flex-wrap justify-start">
        {canManageGlobalCatalog && <TabsTrigger value="property-types">{t("propertyTypesTitle")}</TabsTrigger>}
        <TabsTrigger value="localities">{t("localitiesTitle")}</TabsTrigger>
        {canManageGlobalCatalog && <TabsTrigger value="service-categories">{t("serviceCategoriesTitle")}</TabsTrigger>}
      </TabsList>
      {canManageGlobalCatalog && (
        <TabsContent value="property-types" className="pt-4">
          <PropertyTypesPanel />
        </TabsContent>
      )}
      <TabsContent value="localities" className="pt-4">
        <LocalitiesPanel />
      </TabsContent>
      {canManageGlobalCatalog && (
        <TabsContent value="service-categories" className="pt-4">
          <ServiceCategoriesPanel />
        </TabsContent>
      )}
    </Tabs>
  );
}
