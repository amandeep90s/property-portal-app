import { PlaceholderPage } from "@/features/workspace/components/placeholder-page";

export function AdminVerificationsPage() {
  return (
    <PlaceholderPage
      eyebrow="Operations / Trust"
      title="Verification review"
      description="A review queue for submitted verifications and their supporting documents."
      resources={[
        {
          method: "GET",
          path: "/api/v1/admin/verifications",
          description: "List the verification review queue.",
        },
        {
          method: "POST",
          path: "/api/v1/admin/verifications/:id/start-review",
          description: "Start reviewing a verification.",
        },
        {
          method: "GET",
          path: "/api/v1/admin/verifications/:id/documents",
          description: "List documents attached to a verification.",
        },
        {
          method: "POST",
          path: "/api/v1/admin/verifications/:id/documents/:documentId/access",
          description: "Create a temporary secure URL to review a document.",
        },
        {
          method: "POST",
          path: "/api/v1/admin/verifications/:id/reject",
          description: "Reject a verification with a reason.",
        },
      ]}
    />
  );
}
