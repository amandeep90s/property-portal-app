import {
  adminLoginAction,
  adminLogoutAction,
  adminRefreshAction,
  changeAdminPasswordAction,
  getAdminSessionAction,
  requestAdminLoginCodeAction,
} from "@/features/admin-auth/lib/admin-auth-actions";
import { unwrapApiAction } from "@/lib/api-action-result";

function withSessionLock<T>(operation: () => Promise<T>) {
  if (typeof navigator === "undefined" || !navigator.locks) return operation();
  return navigator.locks.request("property-portal-session", operation);
}

export const adminAuthApi = {
  getSession: async () => unwrapApiAction(await getAdminSessionAction()),
  requestCode: async (input: Parameters<typeof requestAdminLoginCodeAction>[0]) =>
    unwrapApiAction(await requestAdminLoginCodeAction(input)),
  login: async (input: Parameters<typeof adminLoginAction>[0]) =>
    withSessionLock(async () => unwrapApiAction(await adminLoginAction(input))),
  refresh: async (input: Parameters<typeof adminRefreshAction>[0]) =>
    withSessionLock(async () => unwrapApiAction(await adminRefreshAction(input))),
  changePassword: async (input: Parameters<typeof changeAdminPasswordAction>[0]) =>
    withSessionLock(async () => {
      unwrapApiAction(await adminRefreshAction({ activity: true }));
      return unwrapApiAction(await changeAdminPasswordAction(input));
    }),
  logout: async () => withSessionLock(async () => unwrapApiAction(await adminLogoutAction())),
};
