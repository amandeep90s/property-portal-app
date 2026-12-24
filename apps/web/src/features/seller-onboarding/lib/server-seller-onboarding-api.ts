import "server-only";

import {
  adminVerificationIdSchema,
  verificationDocumentUploadResponseSchema,
  verificationDocumentUploadSchema,
  verificationDraftResponseSchema,
  verificationDraftSchema,
  verificationListResponseSchema,
  verificationSubmissionResponseSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getMyVerifications() {
  return apiClient.request("verifications/me?page=1&pageSize=50", verificationListResponseSchema, {
    cache: "no-store",
  });
}

export async function createIdentityVerificationDraft(input: unknown) {
  const parsed = verificationDraftSchema.parse(input);
  return apiClient.request("verifications/drafts", verificationDraftResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsed),
  });
}

export async function uploadIdentityVerificationDocument(id: unknown, formData: FormData) {
  const verificationId = adminVerificationIdSchema.parse({ id }).id;
  const documentType = verificationDocumentUploadSchema.parse({ documentType: formData.get("documentType") });
  const file = formData.get("file");
  if (!(file instanceof File) || file.size <= 0 || file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a non-empty identity document up to 5 MiB.");
  }
  if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
    throw new Error("Only PDF, JPEG, and PNG identity documents are supported.");
  }
  const upload = new FormData();
  upload.set("documentType", documentType.documentType);
  upload.set("file", file);
  return apiClient.request(
    `verifications/${encodeURIComponent(verificationId)}/documents`,
    verificationDocumentUploadResponseSchema,
    { method: "POST", body: upload },
  );
}

export async function submitIdentityVerificationDraft(id: unknown) {
  const verificationId = adminVerificationIdSchema.parse({ id }).id;
  return apiClient.request(
    `verifications/${encodeURIComponent(verificationId)}/submit`,
    verificationSubmissionResponseSchema,
    {
      method: "POST",
    },
  );
}
