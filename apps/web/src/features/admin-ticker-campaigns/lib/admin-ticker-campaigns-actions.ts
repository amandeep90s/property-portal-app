"use server";

import { updateTag } from "next/cache";

import {
  adminTickerCampaignCreateSchema,
  adminTickerCampaignPatchSchema,
  adminTickerCampaignQuerySchema,
  tickerCampaignIdSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import { publicCatalogCache } from "@/lib/public-catalog-cache";

import {
  createAdminTickerCampaign,
  deleteAdminTickerCampaign,
  getAdminTickerCampaigns,
  updateAdminTickerCampaign,
} from "./server-admin-ticker-campaigns-api";

export async function getAdminTickerCampaignsAction(input: unknown) {
  return runApiAction(() => getAdminTickerCampaigns(adminTickerCampaignQuerySchema.parse(input)));
}

export async function createAdminTickerCampaignAction(input: unknown) {
  return runApiAction(async () => {
    const result = await createAdminTickerCampaign(adminTickerCampaignCreateSchema.parse(input));
    updateTag(publicCatalogCache.tickerCampaigns.tag);
    return result;
  });
}

export async function updateAdminTickerCampaignAction(input: unknown) {
  return runApiAction(async () => {
    const parsed = tickerCampaignIdSchema.extend({ patch: adminTickerCampaignPatchSchema }).parse(input);
    const result = await updateAdminTickerCampaign(parsed.id, parsed.patch);
    updateTag(publicCatalogCache.tickerCampaigns.tag);
    return result;
  });
}

export async function deleteAdminTickerCampaignAction(input: unknown) {
  return runApiAction(async () => {
    const parsed = tickerCampaignIdSchema.parse(input);
    const result = await deleteAdminTickerCampaign(parsed.id);
    updateTag(publicCatalogCache.tickerCampaigns.tag);
    return result;
  });
}
