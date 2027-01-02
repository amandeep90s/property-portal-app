import "server-only";

import { publicTickerCampaignListResponseSchema } from "@repo/contracts";
import { publicCatalogCache, publicCatalogFetchOptions } from "@/lib/public-catalog-cache";
import { apiClient } from "@/lib/server-api-client";

export async function getPublicTickerCampaigns() {
  return apiClient.request(
    "ticker-campaigns",
    publicTickerCampaignListResponseSchema,
    publicCatalogFetchOptions(publicCatalogCache.tickerCampaigns),
  );
}
