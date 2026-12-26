"use server";

import { redirect } from "next/navigation";

import {
  adminVerificationActionSchema,
  adminVerificationIdSchema,
  adminVerificationQueueQuerySchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import { decideAdminVerification, getAdminVerifications, getReviewDocumentUrl } from "./server-admin-verifications-api";

export async function getAdminVerificationsAction(input: unknown) {
  return runApiAction(() => getAdminVerifications(adminVerificationQueueQuerySchema.parse(input)));
}

export async function decideAdminVerificationAction(input: unknown) {
  return runApiAction(() => {
    const parsed = adminVerificationActionSchema.parse(input);
    return decideAdminVerification(parsed.id, parsed.decision, parsed.reason);
  });
}

export async function openReviewDocumentAction(formData: FormData) {
  const result = await runApiAction(() =>
    getReviewDocumentUrl(adminVerificationIdSchema.parse({ id: formData.get("id") }).id),
  );
  if (!result.ok) redirect("/admin/verifications?documentError=1");
  redirect(result.data.url);
}
