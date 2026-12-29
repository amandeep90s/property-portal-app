import {
  changePasswordAction,
  getSessionAction,
  loginAction,
  loginWithCodeAction,
  logoutAction,
  registerAction,
  requestPasswordResetAction,
  resendVerificationEmailAction,
  resetPasswordAction,
  verifyEmailAction,
} from "@/features/auth/lib/auth-actions";
import { unwrapApiAction } from "@/lib/api-action-result";

function withSessionLock<T>(operation: () => Promise<T>) {
  if (typeof navigator === "undefined" || !navigator.locks) return operation();
  return navigator.locks.request("property-portal-session", operation);
}

export const authApi = {
  register: async (input: Parameters<typeof registerAction>[0]) => unwrapApiAction(await registerAction(input)),
  verifyEmail: async (input: Parameters<typeof verifyEmailAction>[0]) =>
    unwrapApiAction(await verifyEmailAction(input)),
  resendVerificationEmail: async (input: Parameters<typeof resendVerificationEmailAction>[0]) =>
    unwrapApiAction(await resendVerificationEmailAction(input)),
  login: async (input: Parameters<typeof loginAction>[0]) => unwrapApiAction(await loginAction(input)),
  loginWithCode: async (input: Parameters<typeof loginWithCodeAction>[0]) =>
    withSessionLock(async () => unwrapApiAction(await loginWithCodeAction(input))),
  getSession: async () => withSessionLock(async () => unwrapApiAction(await getSessionAction())),
  logout: async () => withSessionLock(async () => unwrapApiAction(await logoutAction())),
  requestPasswordReset: async (input: Parameters<typeof requestPasswordResetAction>[0]) =>
    unwrapApiAction(await requestPasswordResetAction(input)),
  resetPassword: async (input: Parameters<typeof resetPasswordAction>[0]) =>
    unwrapApiAction(await resetPasswordAction(input)),
  changePassword: async (input: Parameters<typeof changePasswordAction>[0]) =>
    withSessionLock(async () => {
      unwrapApiAction(await getSessionAction());
      return unwrapApiAction(await changePasswordAction(input));
    }),
};
