import "server-only";

import {
  type PublicDealerDirectoryQuery,
  publicDealerDirectoryQuerySchema,
  publicDealerDirectoryResponseSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function listPublicDealers(input: PublicDealerDirectoryQuery) {
  const query = publicDealerDirectoryQuerySchema.parse(input);
  const params = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize) });
  return apiClient.request(`profiles?${params.toString()}`, publicDealerDirectoryResponseSchema, {
    credentials: "omit",
    cache: "no-store",
  });
}
