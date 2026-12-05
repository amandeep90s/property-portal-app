import { PlaceholderPage } from "@/features/workspace/components/placeholder-page";

export function AdminLoginPage() {
  return (
    <PlaceholderPage
      eyebrow="Operations / Sign in"
      title="Administrator sign in"
      description="Administrator sessions require an enabled MFA credential and use a separate session lifetime."
      resources={[
        {
          method: "POST",
          path: "/api/v1/auth/admin/login",
          description: "Sign in with administrator email, password, and MFA code.",
        },
        {
          method: "POST",
          path: "/api/v1/auth/refresh",
          description: "Refresh the active administrator session.",
        },
        {
          method: "POST",
          path: "/api/v1/auth/logout",
          description: "Revoke the current session and clear session cookies.",
        },
      ]}
    />
  );
}
