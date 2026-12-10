import { unwrapApiAction } from "@/lib/api-action-result";
import {
  adminLoginAction,
  adminLogoutAction,
  requestAdminLoginCodeAction,
} from "@/features/admin-auth/lib/admin-auth-actions";

function withSessionLock<T>(operation: () => Promise<T>) {
  if (typeof navigator === "undefined" || !navigator.locks) return operation();
  return navigator.locks.request("property-portal-session", operation);
}

export const adminAuthApi = {
  requestCode: async (input: Parameters<typeof requestAdminLoginCodeAction>[0]) =>
    unwrapApiAction(await requestAdminLoginCodeAction(input)),
  login: async (input: Parameters<typeof adminLoginAction>[0]) =>
    withSessionLock(async () => unwrapApiAction(await adminLoginAction(input))),
  logout: async () => withSessionLock(async () => unwrapApiAction(await adminLogoutAction())),
};
