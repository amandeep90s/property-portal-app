import type { SellerEnquiryStatusInput } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import { getSellerEnquiriesAction, updateSellerEnquiryStatusAction } from "./seller-enquiries-actions";

export const sellerEnquiriesApi = {
  list: async (page: number) => unwrapApiAction(await getSellerEnquiriesAction({ page, pageSize: 20 })),
  updateStatus: async (id: string, input: SellerEnquiryStatusInput) =>
    unwrapApiAction(await updateSellerEnquiryStatusAction(id, input)),
};
