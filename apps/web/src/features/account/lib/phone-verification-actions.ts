"use server";

import { phoneVerificationHistoryQuerySchema, submitManualPhoneVerificationSchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import {
  cancelPhoneVerification,
  getPhoneVerificationHistory,
  getPhoneVerificationStatus,
  submitPhoneVerification,
} from "./server-phone-verification-api";

export async function getPhoneVerificationStatusAction() {
  return runApiAction(getPhoneVerificationStatus);
}

export async function getPhoneVerificationHistoryAction(input: unknown) {
  return runApiAction(() => getPhoneVerificationHistory(phoneVerificationHistoryQuerySchema.parse(input)));
}

export async function submitPhoneVerificationAction(input: unknown) {
  return runApiAction(() => submitPhoneVerification(submitManualPhoneVerificationSchema.parse(input)));
}

export async function cancelPhoneVerificationAction() {
  return runApiAction(cancelPhoneVerification);
}
