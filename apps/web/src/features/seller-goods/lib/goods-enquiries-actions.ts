"use server";

import {
  sellerEnquiryIdSchema,
  sellerGoodsEnquiryQuerySchema,
  sellerGoodsEnquiryStatusInputSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import { listGoodsEnquiries, updateGoodsEnquiryStatus } from "./server-goods-enquiries-api";

export async function listGoodsEnquiriesAction(input: unknown) {
  return runApiAction(() => listGoodsEnquiries(sellerGoodsEnquiryQuerySchema.parse(input)));
}

export async function updateGoodsEnquiryStatusAction(id: unknown, input: unknown) {
  return runApiAction(() =>
    updateGoodsEnquiryStatus(sellerEnquiryIdSchema.parse({ id }).id, sellerGoodsEnquiryStatusInputSchema.parse(input)),
  );
}
