import "server-only";

import {
  type AdminPhoneVerificationDecisionResponse,
  adminPhoneVerificationDecisionResponseSchema,
  type AdminPhoneVerificationDetailResponse,
  adminPhoneVerificationDetailResponseSchema,
  adminPhoneVerificationIdSchema,
  type AdminPhoneVerificationListResponse,
  adminPhoneVerificationListResponseSchema,
  type AdminPhoneVerificationQuery,
  adminPhoneVerificationQuerySchema,
  type AdminPhoneVerificationReject,
  adminPhoneVerificationRejectSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getAdminPhoneVerifications(
  query: AdminPhoneVerificationQuery,
): Promise<AdminPhoneVerificationListResponse> {
  const parsed = adminPhoneVerificationQuerySchema.parse(query);
  const params = new URLSearchParams({
    page: String(parsed.page),
    pageSize: String(parsed.pageSize),
  });
  if (parsed.status) params.set("status", parsed.status);
  if (parsed.q) params.set("q", parsed.q);

  return apiClient.request(`admin/phone-verifications?${params.toString()}`, adminPhoneVerificationListResponseSchema, {
    cache: "no-store",
  });
}

export async function getAdminPhoneVerificationDetail(id: string): Promise<AdminPhoneVerificationDetailResponse> {
  const parsedId = adminPhoneVerificationIdSchema.parse({ id }).id;
  return apiClient.request(`admin/phone-verifications/${parsedId}`, adminPhoneVerificationDetailResponseSchema, {
    cache: "no-store",
  });
}

export async function approveAdminPhoneVerification(id: string): Promise<AdminPhoneVerificationDecisionResponse> {
  const parsedId = adminPhoneVerificationIdSchema.parse({ id }).id;
  return apiClient.request(
    `admin/phone-verifications/${parsedId}/approve`,
    adminPhoneVerificationDecisionResponseSchema,
    { method: "POST" },
  );
}

export async function rejectAdminPhoneVerification(
  id: string,
  body: AdminPhoneVerificationReject,
): Promise<AdminPhoneVerificationDecisionResponse> {
  const parsedId = adminPhoneVerificationIdSchema.parse({ id }).id;
  const parsedBody = adminPhoneVerificationRejectSchema.parse(body);
  return apiClient.request(
    `admin/phone-verifications/${parsedId}/reject`,
    adminPhoneVerificationDecisionResponseSchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsedBody),
    },
  );
}
