import { PlaceholderPage } from "@/features/workspace/components/placeholder-page";

export function AdminOverviewPage() {
  return (
    <PlaceholderPage
      eyebrow="Operations / Overview"
      title="Admin overview"
      description="A scoped operations workspace for administrators with an active MFA session."
      resources={[
        {
          method: "GET",
          path: "/api/v1/admin/dashboard",
          description: "Load dashboard counts allowed by the administrator's permissions.",
        },
        {
          method: "GET",
          path: "/api/v1/admin/access/me",
          description: "Load the current administrator's access grants.",
        },
      ]}
      actions={[
        { label: "Review verifications", href: "/admin/verifications" },
        { label: "Manage users", href: "/admin/users" },
      ]}
    />
  );
}
