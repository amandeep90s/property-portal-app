"use server";

import { sellerEnquiryQuerySchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import { getAdminEnquiries } from "./server-admin-enquiries-api";

export async function getAdminEnquiriesAction(input: unknown) {
  return runApiAction(() => getAdminEnquiries(sellerEnquiryQuerySchema.parse(input)));
}
