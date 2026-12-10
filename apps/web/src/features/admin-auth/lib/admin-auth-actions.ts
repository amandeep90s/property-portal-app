"use server";

import { createAdminAuthApi } from "@repo/api-client";
import type { AdminLoginInput } from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";
import { runApiAction } from "@/lib/api-action-result";

const adminAuthApi = createAdminAuthApi(apiClient);

export async function adminLoginAction(input: AdminLoginInput) {
  return runApiAction(() => adminAuthApi.login(input));
}

export async function adminLogoutAction() {
  return runApiAction(() => adminAuthApi.logout());
}
