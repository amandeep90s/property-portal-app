import type { AdminPhoneVerificationQuery } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  approveAdminPhoneVerificationAction,
  getAdminPhoneVerificationDetailAction,
  getAdminPhoneVerificationsAction,
  rejectAdminPhoneVerificationAction,
} from "./admin-phone-verifications-actions";

export const adminPhoneVerificationsApi = {
  list: async (query: AdminPhoneVerificationQuery) => unwrapApiAction(await getAdminPhoneVerificationsAction(query)),
  getDetail: async (id: string) => unwrapApiAction(await getAdminPhoneVerificationDetailAction(id)),
  approve: async (id: string) => unwrapApiAction(await approveAdminPhoneVerificationAction(id)),
  reject: async (id: string, reason: string) =>
    unwrapApiAction(await rejectAdminPhoneVerificationAction({ id, reason })),
};
