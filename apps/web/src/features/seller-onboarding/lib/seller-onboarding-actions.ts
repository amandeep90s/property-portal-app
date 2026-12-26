"use server";

import { runApiAction } from "@/lib/api-action-result";

import {
  createIdentityVerificationDraft,
  getMyVerifications,
  submitIdentityVerificationDraft,
  uploadIdentityVerificationDocument,
} from "./server-seller-onboarding-api";

export async function getMyVerificationsAction() {
  return runApiAction(getMyVerifications);
}

export async function createIdentityVerificationDraftAction(input: unknown) {
  return runApiAction(() => createIdentityVerificationDraft(input));
}

export async function uploadIdentityVerificationDocumentAction(id: unknown, formData: FormData) {
  return runApiAction(() => uploadIdentityVerificationDocument(id, formData));
}

export async function submitIdentityVerificationDraftAction(id: unknown) {
  return runApiAction(() => submitIdentityVerificationDraft(id));
}
