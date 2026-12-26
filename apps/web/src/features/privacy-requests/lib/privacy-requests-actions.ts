"use server";

import { privacyRequestCreateSchema, privacyRequestListQuerySchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import { createPrivacyRequest, getMyPrivacyRequests } from "./server-privacy-requests-api";

export async function createPrivacyRequestAction(input: unknown) {
  return runApiAction(() => createPrivacyRequest(privacyRequestCreateSchema.parse(input)));
}

export async function getMyPrivacyRequestsAction(input: unknown) {
  return runApiAction(() => getMyPrivacyRequests(privacyRequestListQuerySchema.parse(input)));
}
