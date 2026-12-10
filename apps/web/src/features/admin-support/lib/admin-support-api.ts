import type { AdminPrivacyRequestPatch, AdminPrivacyRequestQuery, AdminUserQuery } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";
import {
  getAdminPrivacyRequestsAction,
  getAdminUsersAction,
  updateAdminPrivacyRequestAction,
} from "./admin-support-actions";

export const adminSupportApi = {
  getUsers: async (query: AdminUserQuery) => unwrapApiAction(await getAdminUsersAction(query)),
  getPrivacyRequests: async (query: AdminPrivacyRequestQuery) =>
    unwrapApiAction(await getAdminPrivacyRequestsAction(query)),
  updatePrivacyRequest: async (id: string, patch: AdminPrivacyRequestPatch) =>
    unwrapApiAction(await updateAdminPrivacyRequestAction({ id, patch })),
};
