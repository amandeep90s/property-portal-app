"use server";

import { runApiAction } from "@/lib/api-action-result";
import { listProviderServiceEnquiries } from "./server-services-api";

export async function listProviderServiceEnquiriesAction(input: unknown) {
  return runApiAction(() => listProviderServiceEnquiries(input));
}
