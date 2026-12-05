import { PlaceholderPage } from "@/features/workspace/components/placeholder-page";

export function AdminAccessPage() {
  return (
    <PlaceholderPage
      eyebrow="Operations / Security"
      title="Your access"
      description="View the grants that determine which administrative work is available to your account."
      resources={[
        {
          method: "GET",
          path: "/api/v1/admin/access/me",
          description: "Load the current administrator's grants and assigned scope.",
        },
      ]}
    />
  );
}
