import { PlaceholderPage } from "@/features/workspace/components/placeholder-page";

export function VerificationsPage() {
  return (
    <PlaceholderPage
      eyebrow="Customer workspace / Trust"
      title="Verification"
      description="Track verification records and prepare the steps for submitting evidence."
      resources={[
        {
          method: "GET",
          path: "/api/v1/verifications/me",
          description: "List the signed-in user's verification records and review status.",
        },
        {
          method: "POST",
          path: "/api/v1/verifications/drafts",
          description:
            "Create a verification draft. The API currently limits this to configured development or test data.",
        },
        {
          method: "POST",
          path: "/api/v1/verifications/:id/documents",
          description: "Upload a PDF, JPEG, or PNG document (up to 5 MiB).",
        },
        {
          method: "POST",
          path: "/api/v1/verifications/:id/submit",
          description: "Submit a verification for review.",
        },
      ]}
    />
  );
}
