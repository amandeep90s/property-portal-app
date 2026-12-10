import "server-only";

import { createAdminAuthApi } from "@repo/api-client";
import { apiClient } from "@/lib/server-api-client";

const adminAuthApi = createAdminAuthApi(apiClient);

export async function getCurrentAdminAccess() {
  return adminAuthApi.getAccess();
}
