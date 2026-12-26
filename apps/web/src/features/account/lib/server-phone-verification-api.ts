import "server-only";

import {
  type PhoneVerificationCancelResponse,
  phoneVerificationCancelResponseSchema,
  type PhoneVerificationHistoryQuery,
  phoneVerificationHistoryQuerySchema,
  type PhoneVerificationHistoryResponse,
  phoneVerificationHistoryResponseSchema,
  type PhoneVerificationStatusResponse,
  phoneVerificationStatusResponseSchema,
  type SubmitManualPhoneVerification,
  submitManualPhoneVerificationSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getPhoneVerificationStatus(): Promise<PhoneVerificationStatusResponse> {
  return apiClient.request("phone-verification/status", phoneVerificationStatusResponseSchema, {
    cache: "no-store",
  });
}

export async function getPhoneVerificationHistory(
  query: PhoneVerificationHistoryQuery,
): Promise<PhoneVerificationHistoryResponse> {
  const parsed = phoneVerificationHistoryQuerySchema.parse(query);
  const params = new URLSearchParams({
    page: String(parsed.page),
    pageSize: String(parsed.pageSize),
  });
  return apiClient.request(`phone-verification/history?${params.toString()}`, phoneVerificationHistoryResponseSchema, {
    cache: "no-store",
  });
}

export async function submitPhoneVerification(
  input: SubmitManualPhoneVerification,
): Promise<PhoneVerificationStatusResponse> {
  const parsed = submitManualPhoneVerificationSchema.parse(input);
  return apiClient.request("phone-verification/submit", phoneVerificationStatusResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsed),
  });
}

export async function cancelPhoneVerification(): Promise<PhoneVerificationCancelResponse> {
  return apiClient.request("phone-verification/cancel", phoneVerificationCancelResponseSchema, {
    method: "POST",
  });
}
