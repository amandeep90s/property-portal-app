"use client";

import { unwrapApiAction } from "@/lib/api-action-result";

import {
  createIdentityVerificationDraftAction,
  getMyVerificationsAction,
  submitIdentityVerificationDraftAction,
  uploadIdentityVerificationDocumentAction,
} from "./seller-onboarding-actions";

export const sellerOnboardingApi = {
  getMyVerifications: async () => unwrapApiAction(await getMyVerificationsAction()),
  createIdentityDraft: async (input: unknown) => unwrapApiAction(await createIdentityVerificationDraftAction(input)),
  uploadIdentityDocument: async (id: string, formData: FormData) =>
    unwrapApiAction(await uploadIdentityVerificationDocumentAction(id, formData)),
  submitIdentityDraft: async (id: string) => unwrapApiAction(await submitIdentityVerificationDraftAction(id)),
};
