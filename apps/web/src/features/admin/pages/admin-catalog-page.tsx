import { PlaceholderPage } from "@/features/workspace/components/placeholder-page";

export function AdminCatalogPage() {
  return (
    <PlaceholderPage
      eyebrow="Operations / Configuration"
      title="Property catalog"
      description="Manage the property types and localities available to listing workflows."
      resources={[
        {
          method: "GET",
          path: "/api/v1/admin/property-types",
          description: "List property types, including inactive entries.",
        },
        {
          method: "POST",
          path: "/api/v1/admin/property-types",
          description: "Create a property type.",
        },
        {
          method: "PATCH",
          path: "/api/v1/admin/property-types/:id",
          description: "Update a property type.",
        },
        {
          method: "GET",
          path: "/api/v1/admin/localities",
          description: "List localities within the administrator's configuration scope.",
        },
        { method: "POST", path: "/api/v1/admin/localities", description: "Create a locality." },
        {
          method: "PATCH",
          path: "/api/v1/admin/localities/:id",
          description: "Update a locality.",
        },
      ]}
    />
  );
}
