import "server-only";

import {
  phoneVerificationConfirmSchema,
  phoneVerificationRequestSchema,
  phoneVerificationRequestResponseSchema,
  messageResponseSchema,
  verificationListResponseSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getMyVerifications() {
  return apiClient.request("verifications/me?page=1&pageSize=50", verificationListResponseSchema, {
    cache: "no-store",
  });
}

export async function requestPhoneVerification(input: unknown) {
  const parsedInput = phoneVerificationRequestSchema.parse(input);
  return apiClient.request("auth/otp/request", phoneVerificationRequestResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
  });
}

export async function verifyPhoneVerification(input: unknown) {
  const parsedInput = phoneVerificationConfirmSchema.parse(input);
  return apiClient.request("auth/otp/verify", messageResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
  });
}
