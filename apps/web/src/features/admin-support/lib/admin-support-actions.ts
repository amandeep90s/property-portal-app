"use server";

import {
  adminPrivacyRequestPatchSchema,
  adminPrivacyRequestQuerySchema,
  adminUserQuerySchema,
  privacyRequestIdSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import { getAdminPrivacyRequests, getAdminUsers, updateAdminPrivacyRequest } from "./server-admin-support-api";

export async function getAdminUsersAction(input: unknown) {
  return runApiAction(() => getAdminUsers(adminUserQuerySchema.parse(input)));
}

export async function getAdminPrivacyRequestsAction(input: unknown) {
  return runApiAction(() => getAdminPrivacyRequests(adminPrivacyRequestQuerySchema.parse(input)));
}

export async function updateAdminPrivacyRequestAction(input: unknown) {
  return runApiAction(() => {
    const parsed = privacyRequestIdSchema.extend({ patch: adminPrivacyRequestPatchSchema }).parse(input);
    return updateAdminPrivacyRequest(parsed.id, parsed.patch);
  });
}
