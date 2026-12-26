"use client";

import type { LocalityScope } from "../lib/locality-scopes";
import { LocalitiesPanel } from "./localities-panel";
import { PropertyTypesPanel } from "./property-types-panel";
import { ServiceCategoriesPanel } from "./service-categories-panel";

export type AdminConfigurationSection = "property-types" | "localities" | "service-categories";

export function AdminConfigurationWorkspace({
  section,
  canManageGlobalCatalog,
  localityScopes,
}: Readonly<{
  section: AdminConfigurationSection;
  canManageGlobalCatalog: boolean;
  localityScopes: LocalityScope[] | null;
}>) {
  return (
    <div className="grid min-w-0 gap-5">
      {section === "property-types" && canManageGlobalCatalog && <PropertyTypesPanel />}
      {section === "localities" && <LocalitiesPanel scopes={localityScopes} />}
      {section === "service-categories" && canManageGlobalCatalog && <ServiceCategoriesPanel />}
    </div>
  );
}
