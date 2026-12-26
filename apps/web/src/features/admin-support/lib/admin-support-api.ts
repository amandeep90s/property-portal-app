import type {
  AdminPrivacyRequestPatch,
  AdminPrivacyRequestQuery,
  AdminUserQuery,
  AdminUserStatusPatch,
} from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  getAdminPrivacyRequestsAction,
  getAdminUsersAction,
  updateAdminPrivacyRequestAction,
  updateAdminUserStatusAction,
} from "./admin-support-actions";

export const adminSupportApi = {
  getUsers: async (query: AdminUserQuery) => unwrapApiAction(await getAdminUsersAction(query)),
  updateUserStatus: async (id: string, patch: AdminUserStatusPatch) =>
    unwrapApiAction(await updateAdminUserStatusAction({ id, patch })),
  getPrivacyRequests: async (query: AdminPrivacyRequestQuery) =>
    unwrapApiAction(await getAdminPrivacyRequestsAction(query)),
  updatePrivacyRequest: async (id: string, patch: AdminPrivacyRequestPatch) =>
    unwrapApiAction(await updateAdminPrivacyRequestAction({ id, patch })),
};
