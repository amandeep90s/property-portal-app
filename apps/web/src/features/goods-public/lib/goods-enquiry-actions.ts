"use server";

import { goodsDraftIdSchema, goodsEnquiryCreateSchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import { createGoodsEnquiry } from "./goods-enquiry-server";

export async function createGoodsEnquiryAction(id: unknown, input: unknown) {
  return runApiAction(() =>
    createGoodsEnquiry(goodsDraftIdSchema.parse({ id }).id, goodsEnquiryCreateSchema.parse(input)),
  );
}
