import "server-only";

import {
  adminVerificationDecisionResponseSchema,
  adminVerificationIdSchema,
  type AdminVerificationQueueQuery,
  adminVerificationQueueQuerySchema,
  adminVerificationQueueResponseSchema,
  adminVerificationRejectSchema,
  verificationDocumentAccessResponseSchema,
  verificationDocumentListResponseSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getAdminVerifications(query: AdminVerificationQueueQuery) {
  const parsed = adminVerificationQueueQuerySchema.parse(query);
  const params = new URLSearchParams({ page: String(parsed.page), pageSize: String(parsed.pageSize) });
  return apiClient.request(`admin/verifications?${params}`, adminVerificationQueueResponseSchema, {
    cache: "no-store",
  });
}

export async function decideAdminVerification(
  id: unknown,
  decision: "start-review" | "approve" | "reject",
  reason?: unknown,
) {
  const parsedId = adminVerificationIdSchema.parse({ id }).id;
  const body = decision === "reject" ? JSON.stringify(adminVerificationRejectSchema.parse({ reason })) : undefined;
  return apiClient.request(`admin/verifications/${parsedId}/${decision}`, adminVerificationDecisionResponseSchema, {
    method: "POST",
    ...(body ? { headers: { "Content-Type": "application/json" }, body } : {}),
    cache: "no-store",
  });
}

export async function getReviewDocumentUrl(id: unknown) {
  const parsedId = adminVerificationIdSchema.parse({ id }).id;
  const documents = await apiClient.request(
    `admin/verifications/${parsedId}/documents`,
    verificationDocumentListResponseSchema,
    { cache: "no-store" },
  );
  if (documents.items.length !== 1 || !documents.items[0]) {
    throw new Error("A single current verification document is required");
  }
  const documentId = documents.items[0].id;
  return apiClient.request(
    `admin/verifications/${parsedId}/documents/${documentId}/access`,
    verificationDocumentAccessResponseSchema,
    { method: "POST", cache: "no-store" },
  );
}
