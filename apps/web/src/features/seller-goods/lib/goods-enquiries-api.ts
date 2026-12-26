import type { SellerGoodsEnquiryStatusInput } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import { listGoodsEnquiriesAction, updateGoodsEnquiryStatusAction } from "./goods-enquiries-actions";

export const goodsEnquiriesApi = {
  list: async (page: number) => unwrapApiAction(await listGoodsEnquiriesAction({ page, pageSize: 20 })),
  updateStatus: async (id: string, input: SellerGoodsEnquiryStatusInput) =>
    unwrapApiAction(await updateGoodsEnquiryStatusAction(id, input)),
};
