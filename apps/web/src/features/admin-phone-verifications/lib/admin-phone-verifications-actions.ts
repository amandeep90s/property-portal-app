"use server";

import {
  adminPhoneVerificationIdSchema,
  adminPhoneVerificationQuerySchema,
  adminPhoneVerificationRejectSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import {
  approveAdminPhoneVerification,
  getAdminPhoneVerificationDetail,
  getAdminPhoneVerifications,
  rejectAdminPhoneVerification,
} from "./server-admin-phone-verifications-api";

export async function getAdminPhoneVerificationsAction(input: unknown) {
  return runApiAction(() => getAdminPhoneVerifications(adminPhoneVerificationQuerySchema.parse(input)));
}

export async function getAdminPhoneVerificationDetailAction(input: unknown) {
  const { id } = adminPhoneVerificationIdSchema.parse({ id: input });
  return runApiAction(() => getAdminPhoneVerificationDetail(id));
}

export async function approveAdminPhoneVerificationAction(input: unknown) {
  const { id } = adminPhoneVerificationIdSchema.parse({ id: input });
  return runApiAction(() => approveAdminPhoneVerification(id));
}

export async function rejectAdminPhoneVerificationAction(input: { id: unknown; reason: unknown }) {
  const { id } = adminPhoneVerificationIdSchema.parse({ id: input.id });
  const body = adminPhoneVerificationRejectSchema.parse({ reason: input.reason });
  return runApiAction(() => rejectAdminPhoneVerification(id, body));
}
