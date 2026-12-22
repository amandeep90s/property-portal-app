"use client";

import { unwrapApiAction } from "@/lib/api-action-result";
import { getMyVerificationsAction } from "./seller-onboarding-actions";

export const sellerOnboardingApi = {
  getMyVerifications: async () => unwrapApiAction(await getMyVerificationsAction()),
};
