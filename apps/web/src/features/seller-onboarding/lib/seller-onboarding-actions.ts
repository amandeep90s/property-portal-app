"use server";

import { phoneVerificationConfirmSchema, phoneVerificationRequestSchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import { getMyVerifications, requestPhoneVerification, verifyPhoneVerification } from "./server-seller-onboarding-api";

export async function getMyVerificationsAction() {
  return runApiAction(getMyVerifications);
}

export async function requestPhoneVerificationAction(input: unknown) {
  return runApiAction(() => requestPhoneVerification(phoneVerificationRequestSchema.parse(input)));
}

export async function verifyPhoneVerificationAction(input: unknown) {
  return runApiAction(() => verifyPhoneVerification(phoneVerificationConfirmSchema.parse(input)));
}
