import type { PrivacyRequestCreate, PrivacyRequestListQuery } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import { createPrivacyRequestAction, getMyPrivacyRequestsAction } from "./privacy-requests-actions";

export const privacyRequestsApi = {
  create: async (input: PrivacyRequestCreate) => unwrapApiAction(await createPrivacyRequestAction(input)),
  getMine: async (query: PrivacyRequestListQuery) => unwrapApiAction(await getMyPrivacyRequestsAction(query)),
};
