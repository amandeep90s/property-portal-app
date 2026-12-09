"use client";

import { unwrapApiAction } from "@/lib/api-action-result";
import {
  getMyVerificationsAction,
  requestPhoneVerificationAction,
  verifyPhoneVerificationAction,
} from "./seller-onboarding-actions";

export const sellerOnboardingApi = {
  getMyVerifications: async () => unwrapApiAction(await getMyVerificationsAction()),
  requestPhoneVerification: async (input: unknown) => unwrapApiAction(await requestPhoneVerificationAction(input)),
  verifyPhoneVerification: async (input: unknown) => unwrapApiAction(await verifyPhoneVerificationAction(input)),
};
