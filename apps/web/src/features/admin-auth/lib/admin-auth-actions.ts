"use server";

import { createAdminAuthApi } from "@repo/api-client";
import type { AdminLoginInput, AdminRefreshInput, ChangePasswordInput, LoginInput } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import { apiClient } from "@/lib/server-api-client";

const adminAuthApi = createAdminAuthApi(apiClient);

export async function requestAdminLoginCodeAction(input: LoginInput) {
  return runApiAction(() => adminAuthApi.requestCode(input));
}

export async function adminLoginAction(input: AdminLoginInput) {
  return runApiAction(() => adminAuthApi.login(input));
}

export async function adminRefreshAction(input: AdminRefreshInput) {
  return runApiAction(() => adminAuthApi.refresh(input));
}

export async function getAdminSessionAction() {
  return runApiAction(() => adminAuthApi.getSession());
}

export async function adminLogoutAction() {
  return runApiAction(() => adminAuthApi.logout());
}

export async function changeAdminPasswordAction(input: ChangePasswordInput) {
  return runApiAction(() => adminAuthApi.changePassword(input));
}
