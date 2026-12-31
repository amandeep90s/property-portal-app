import "server-only";

import {
  type AdminTickerCampaignCreate,
  adminTickerCampaignCreateSchema,
  adminTickerCampaignListResponseSchema,
  type AdminTickerCampaignPatch,
  adminTickerCampaignPatchSchema,
  type AdminTickerCampaignQuery,
  adminTickerCampaignQuerySchema,
  adminTickerCampaignResponseSchema,
  tickerCampaignDeletedResponseSchema,
  tickerCampaignIdSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getAdminTickerCampaigns(query: AdminTickerCampaignQuery) {
  const parsed = adminTickerCampaignQuerySchema.parse(query);
  const params = new URLSearchParams({ page: String(parsed.page), pageSize: String(parsed.pageSize) });
  return apiClient.request(`admin/ticker-campaigns?${params}`, adminTickerCampaignListResponseSchema, {
    cache: "no-store",
  });
}

export async function createAdminTickerCampaign(input: AdminTickerCampaignCreate) {
  const parsed = adminTickerCampaignCreateSchema.parse(input);
  return apiClient.request("admin/ticker-campaigns", adminTickerCampaignResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsed),
    cache: "no-store",
  });
}

export async function updateAdminTickerCampaign(id: string, patch: AdminTickerCampaignPatch) {
  const parsedId = tickerCampaignIdSchema.parse({ id });
  const parsedPatch = adminTickerCampaignPatchSchema.parse(patch);
  return apiClient.request(`admin/ticker-campaigns/${parsedId.id}`, adminTickerCampaignResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedPatch),
    cache: "no-store",
  });
}

export async function deleteAdminTickerCampaign(id: string) {
  const parsedId = tickerCampaignIdSchema.parse({ id });
  return apiClient.request(`admin/ticker-campaigns/${parsedId.id}`, tickerCampaignDeletedResponseSchema, {
    method: "DELETE",
    cache: "no-store",
  });
}
