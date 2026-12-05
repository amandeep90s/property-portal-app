import { PlaceholderPage } from "@/features/workspace/components/placeholder-page";

export function ProfilePage() {
  return (
    <PlaceholderPage
      eyebrow="Customer workspace / Account"
      title="Your profile"
      description="Manage the public profile and capabilities connected to your account."
      resources={[
        {
          method: "GET",
          path: "/api/v1/profiles/me",
          description: "Load the signed-in user's profile.",
        },
        {
          method: "PUT",
          path: "/api/v1/profiles/me",
          description: "Create or replace the profile.",
        },
        { method: "PATCH", path: "/api/v1/profiles/me", description: "Update profile fields." },
        {
          method: "POST",
          path: "/api/v1/profiles/me/capabilities",
          description: "Activate a profile capability.",
        },
      ]}
    />
  );
}
