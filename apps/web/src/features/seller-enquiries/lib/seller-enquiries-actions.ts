"use server";

import { sellerEnquiryIdSchema, sellerEnquiryQuerySchema, sellerEnquiryStatusInputSchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import { getSellerEnquiries, updateSellerEnquiryStatus } from "./server-seller-enquiries-api";

export async function getSellerEnquiriesAction(input: unknown) {
  return runApiAction(() => getSellerEnquiries(sellerEnquiryQuerySchema.parse(input)));
}

export async function updateSellerEnquiryStatusAction(id: unknown, input: unknown) {
  return runApiAction(() => {
    const parsedId = sellerEnquiryIdSchema.parse({ id }).id;
    const parsedInput = sellerEnquiryStatusInputSchema.parse(input);
    return updateSellerEnquiryStatus(parsedId, parsedInput);
  });
}
