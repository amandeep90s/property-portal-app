import { PlaceholderPage } from "@/features/workspace/components/placeholder-page";

export function AdminUsersPage() {
  return (
    <PlaceholderPage
      eyebrow="Operations / Users"
      title="User support"
      description="Review non-admin user accounts and manage account status with an audit reason."
      resources={[
        {
          method: "GET",
          path: "/api/v1/admin/users",
          description: "List users. Requires the global USER_SUPPORT permission.",
        },
        {
          method: "PATCH",
          path: "/api/v1/admin/users/:id/status",
          description: "Suspend or reactivate a user with a reason.",
        },
      ]}
    />
  );
}
