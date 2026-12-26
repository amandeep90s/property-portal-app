import type {
  ViewingRequestCreateInput,
  ViewingRequestCustomerStatusInput,
  ViewingRequestListQuery,
  ViewingRequestStatusInput,
} from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  createViewingRequestAction,
  getMyViewingRequestsAction,
  getSellerViewingRequestsAction,
  updateCustomerViewingRequestStatusAction,
  updateSellerViewingRequestStatusAction,
} from "./viewing-requests-actions";

export const viewingRequestsApi = {
  create: async (listingId: string, input: ViewingRequestCreateInput) =>
    unwrapApiAction(await createViewingRequestAction(listingId, input)),
  getMine: async (query: ViewingRequestListQuery) => unwrapApiAction(await getMyViewingRequestsAction(query)),
  getForSeller: async (query: ViewingRequestListQuery) => unwrapApiAction(await getSellerViewingRequestsAction(query)),
  updateForSeller: async (id: string, input: ViewingRequestStatusInput) =>
    unwrapApiAction(await updateSellerViewingRequestStatusAction(id, input)),
  updateForCustomer: async (id: string, input: ViewingRequestCustomerStatusInput) =>
    unwrapApiAction(await updateCustomerViewingRequestStatusAction(id, input)),
};
