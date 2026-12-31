import "server-only";

import { publicTickerCampaignListResponseSchema } from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getPublicTickerCampaigns() {
  return apiClient.request("ticker-campaigns", publicTickerCampaignListResponseSchema, {
    next: { revalidate: 30 },
  });
}
