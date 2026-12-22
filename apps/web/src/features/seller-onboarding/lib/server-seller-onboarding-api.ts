import "server-only";

import { verificationListResponseSchema } from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getMyVerifications() {
  return apiClient.request("verifications/me?page=1&pageSize=50", verificationListResponseSchema, {
    cache: "no-store",
  });
}
