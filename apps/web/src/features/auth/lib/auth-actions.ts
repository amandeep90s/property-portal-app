"use server";

import { createAuthApi } from "@repo/api-client";
import type {
  ChangePasswordInput,
  EmailInput,
  LoginInput,
  LoginWithCodeInput,
  RegisterInput,
  ResetPasswordInput,
  TokenInput,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import { apiClient } from "@/lib/server-api-client";

const authApi = createAuthApi(apiClient);

export async function registerAction(input: RegisterInput) {
  return runApiAction(() => authApi.register(input));
}

export async function verifyEmailAction(input: TokenInput) {
  return runApiAction(() => authApi.verifyEmail(input));
}

export async function resendVerificationEmailAction(input: EmailInput) {
  return runApiAction(() => authApi.resendVerificationEmail(input));
}

export async function loginAction(input: LoginInput) {
  return runApiAction(() => authApi.login(input));
}

export async function loginWithCodeAction(input: LoginWithCodeInput) {
  return runApiAction(() => authApi.loginWithCode(input));
}

export async function getSessionAction() {
  return runApiAction(() => authApi.getSession());
}

export async function logoutAction() {
  return runApiAction(() => authApi.logout());
}

export async function requestPasswordResetAction(input: EmailInput) {
  return runApiAction(() => authApi.requestPasswordReset(input));
}

export async function resetPasswordAction(input: ResetPasswordInput) {
  return runApiAction(() => authApi.resetPassword(input));
}

export async function changePasswordAction(input: ChangePasswordInput) {
  return runApiAction(() => authApi.changePassword(input));
}
