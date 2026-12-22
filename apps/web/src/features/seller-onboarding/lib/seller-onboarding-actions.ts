"use server";

import { runApiAction } from "@/lib/api-action-result";
import { getMyVerifications } from "./server-seller-onboarding-api";

export async function getMyVerificationsAction() {
  return runApiAction(getMyVerifications);
}
